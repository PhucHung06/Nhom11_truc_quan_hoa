/* Static daily aggregates. Dates and week boundaries use UTC throughout. */
const Analytics = (() => {
  const dayMs = 86400000;
  const shortDate = new Intl.DateTimeFormat('vi-VN', {timeZone: 'UTC', day: 'numeric', month: 'numeric', year: '2-digit'});
  const unknown = value => value == null || ['', '(not set)', '(not provided)', '(none)'].includes(value.trim().toLowerCase());
  const name = value => unknown(value) ? 'Không xác định' : value;
  const add = (map, key, value) => map.set(key, (map.get(key) || 0) + value);
  const sort = rows => rows.sort((a, b) => b.views - a.views || a.name.localeCompare(b.name, 'vi'));
  const ranked = map => sort(Array.from(map, ([name, views]) => ({name, views})));
  const weekday = ms => (new Date(ms).getUTCDay() + 6) % 7;
  const labels = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
  const cityKey = (city, country) => JSON.stringify([city, country]);

  function distinguishPlaces(source) {
    const counts = new Map();
    for (const [city,country] of source.locations) add(counts, cityKey(city,country), 1);
    const locations = source.locations.map(([city,country,lat,lon]) => {
      if (unknown(city) || counts.get(cityKey(city,country)) === 1) return [city,country,lat,lon];
      const position = lat == null || lon == null ? 'thiếu tọa độ' : lat + ', ' + lon;
      return [city + ' [' + position + ']', country, lat, lon];
    });
    return {...source, locations, includeUnknownCity: true};
  }

  // Prepare once per dimension selection. Range changes reuse these observations.

  function prepare(source, filters = {}) {
    const places = source.locations.map(([city, country]) =>
      (filters.country == null || filters.country === name(country)) &&
      (filters.city == null || filters.city === cityKey(name(city), name(country))));
    const entries = source.content.map(([, g]) => filters.topic == null || filters.topic === source.groups[g]);
    const restrict = filters.country != null || filters.city != null || filters.topic != null;
    const days = source.days.map(([iso, raw]) => {
      const ms = Date.parse(iso), dow = weekday(ms);
      const eligible = filters.dow == null || filters.dow === dow;
      const facts = eligible && !restrict ? raw : [];
      let val = 0, users = 0;
      if (eligible) for (let i = 0; i < raw.length; i += 4) {
        const loc = raw[i], entry = raw[i+1];
        if (restrict && (!places[loc] || !entries[entry])) continue;
        val += raw[i+2];
        users += raw[i+3];
        if (restrict) facts.push(loc, entry, raw[i+2], raw[i+3]);
      }
      return {iso, ms, dow, date: shortDate.format(ms), eligible, facts, val, users};
    });
    return {...source, days};
  }

  function summarize(data, start, end) {
    const pages = new Set(), locations = new Map(), countries = new Map(), cityGroups = new Map();
    const groups = new Map(data.topics.map(topic => [topic, new Map()]));
    const dow = labels.map((full, i) => ({label: i === 6 ? 'CN' : 'T' + (i + 2), full, views: 0, count: 0}));
    const daily = [], points = [], cities = [];
    let views = 0, users = 0, unmapped = 0, unknownCity = 0, unknownPage = 0;
    let hasMatches = false;
    for (let i = start; i <= end; i++) {
      const {iso, ms, dow: index, date, eligible, facts, val, users: dayUsers} = data.days[i];
      if (!eligible) continue;
      const topicViews = new Map();
      daily.push({iso, ms, date, val, topicViews});
      views += val;
      users += dayUsers;
      dow[index].views += val;
      dow[index].count++;
      if (facts.length) hasMatches = true;
      for (let j = 0; j < facts.length; j += 4) {
        const [p, g] = data.content[facts[j+1]];
        const count = facts[j+2];
        add(locations, facts[j], count);
        if (unknown(data.pages[p])) unknownPage += count;
        else if (count > 0) pages.add(p);
        const entries = groups.get(data.groups[g]);
        if (entries) {
          add(entries, name(data.pages[p]), count);
          add(topicViews, data.groups[g], count);
        }
      }
    }
    for (const [id, count] of locations) {
      const [city, rawCountry, lat, lon] = data.locations[id];
      const country = name(rawCountry);
      add(countries, country, count);
      if (data.includeUnknownCity || !unknown(city)) {
        if (!cityGroups.has(country)) cityGroups.set(country, new Map());
        add(cityGroups.get(country), name(city), count);
      }
      if (unknown(city)) unknownCity += count;
      if (unknown(city) || !Number.isFinite(lat) || !Number.isFinite(lon) ||
          Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) unmapped += count;
      else points.push({name: city, country, lat, lon, views: count});
    }
    for (const [country, group] of cityGroups) {
      for (const [city, count] of group) cities.push({name: city, country, views: count});
    }
    const topics = [];
    for (const [name, group] of groups) {
      const articles = ranked(group);
      if (articles.length) topics.push({name, articles, views: articles.reduce((sum, a) => sum + a.views, 0)});
    }
    return {views, users, hasMatches, pageCount: pages.size, daily, dow, topics: sort(topics), countries: ranked(countries),
      cities: sort(cities), points: sort(points), unmapped, unknownCity, unknownPage};
  }

  function previousPeriod(data, start, end) {
    const first = data.days[start].ms;
    const days = 1 + (data.days[end].ms - first) / dayMs;
    const from = first - days * dayMs, to = first - dayMs;
    const offset = start - days;
    const complete = end - start + 1 === days && offset >= 0 &&
      data.days[offset].ms === from && data.days[start-1].ms === to;
    return {from, to, summary: complete ? summarize(data, offset, start-1) : null};
  }

  function weekly(daily) {
    const result = [];
    for (const day of daily) {
      const monday = day.ms - weekday(day.ms) * dayMs;
      let week = result[result.length - 1];
      if (!week || week.monday !== monday) {
        week = {monday, date: day.date, days: 0, val: 0, topicViews: new Map()};
        result.push(week);
      }
      week.val += day.val;
      week.endDate = day.date;
      week.days++;
      for (const [topic, views] of day.topicViews) add(week.topicViews, topic, views);
    }
    return result;
  }

  // Tukey upper fence, using comparable (complete) periods only.
  function peaks(series) {
    const observations = series.filter(p => (p.calendarDays ?? p.days) === 7);
    if (observations.length < 4) return [];
    const sorted = observations.map(p => p.val).sort((a,b) => a-b);
    function quantile(q) {
      const pos = (sorted.length-1)*q, lo = Math.floor(pos);
      return sorted[lo] + (pos-lo)*(sorted[Math.ceil(pos)]-sorted[lo]);
    }
    const upper = quantile(.75) + 1.5*(quantile(.75)-quantile(.25));
    return observations.filter(p => p.val > upper)
      .filter(p => {
        const i = series.indexOf(p);
        return p.val > (series[i-1]?.val ?? -1) && p.val >= (series[i+1]?.val ?? -1);
      })
      .sort((a,b) => b.val-a.val).slice(0,3)
      .map(p => ({point: p, topic: ranked(p.topicViews)[0]}));
  }

  function trend(series, position = (_, i) => i) {
    if (series.length < 2) return null;
    const xs = series.map(position);
    const middle = xs.reduce((sum, x) => sum + x, 0) / xs.length;
    const mean = series.reduce((sum, p) => sum + p.val, 0) / series.length;
    let xy = 0, xx = 0;
    series.forEach((p, i) => {
      xy += (xs[i] - middle) * (p.val - mean);
      xx += (xs[i] - middle) ** 2;
    });
    return [xs[0], xs.at(-1)].map(x => mean + (x-middle)*xy/xx);
  }

  function topWithRest(rows, n) {
    if (rows.length <= n) return rows;
    const rest = rows.slice(n);
    return [...rows.slice(0, n), {name: 'Còn lại (' + rest.length + ')', views: rest.reduce((s,r) => s+r.views,0)}];
  }
  return {distinguishPlaces, prepare, cityKey, labels, summarize, previousPeriod, weekly, peaks, trend, topWithRest};
})();
