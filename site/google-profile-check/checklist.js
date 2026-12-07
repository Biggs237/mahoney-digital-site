(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.GBP = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const STORAGE_KEY = "md-gbp-checklist-v1";

  const ITEMS = [
    {
      id: "name",
      group: "How people reach you",
      title: "Business name matches your signs and website",
      detail: "Use the real business name. Leave keywords out of the name field.",
      next: "Make the profile name match the name on your truck, invoices, and website.",
      priority: 3,
    },
    {
      id: "phone",
      group: "How people reach you",
      title: "Phone number is the one that rings",
      detail: "Use the number a customer should call. Try it from another phone.",
      next: "Put the real call number on the profile and confirm it rings.",
      priority: 2,
    },
    {
      id: "hours",
      group: "How people reach you",
      title: "Hours match when you actually work",
      detail: "Include closed days. If you are by appointment, say so.",
      next: "Fill in hours, including days you are closed or by appointment only.",
      priority: 4,
    },
    {
      id: "service-area",
      group: "How people reach you",
      title: "Address or service area is set",
      detail: "Use a shop address if people visit you. Use a service area if you go to them.",
      next: "Set a correct address, a service area, or both, based on how customers find you.",
      priority: 5,
    },
    {
      id: "website",
      group: "How people reach you",
      title: "Website link opens your site",
      detail: "The link should load on a phone and show how to call you.",
      next: "Add a website link that opens on a phone and shows your phone number.",
      priority: 6,
    },
    {
      id: "category",
      group: "What you do",
      title: "Primary category matches the job you want",
      detail: "Pick the category customers would search, such as plumber or lawn care.",
      next: "Set the primary category to the main job you want calls for.",
      priority: 1,
    },
    {
      id: "categories-extra",
      group: "What you do",
      title: "Extra categories are services you really offer",
      detail: "Add only work you will take. Categories you do not do confuse people.",
      next: "Drop extra categories for work you do not want, and add any real services that are missing.",
      priority: 11,
    },
    {
      id: "photos",
      group: "Proof and activity",
      title: "Real photos are on the profile",
      detail: "Add a logo, a cover photo, and pictures of your work, truck, or shop.",
      next: "Add a logo, a cover photo, and a few real photos of the work.",
      priority: 7,
    },
    {
      id: "posts",
      group: "Proof and activity",
      title: "A recent post, or a plan to post",
      detail: "One useful update a month is enough: a finished job, a season, or how to book.",
      next: "Publish one plain update about a job, a season, or how to book you.",
      priority: 12,
    },
    {
      id: "qa",
      group: "Proof and activity",
      title: "Common questions have an answer",
      detail: "Add what people already ask by phone: areas, pricing style, emergency work.",
      next: "Answer a few questions customers already ask you by phone.",
      priority: 10,
    },
    {
      id: "reviews",
      group: "Proof and activity",
      title: "You reply to reviews",
      detail: "A short thank-you is enough. Reply to the rough ones without arguing.",
      next: "Reply to recent reviews, including a short thanks on the good ones.",
      priority: 9,
    },
    {
      id: "nap",
      group: "Same details everywhere",
      title: "Name, address, and phone match your other listings",
      detail: "The profile, your website, and other directories should show the same details.",
      next: "Line up the name, address, and phone on the profile with your website and other listings.",
      priority: 8,
    },
  ];

  const byId = new Map(ITEMS.map(function (item) {
    return [item.id, item];
  }));

  function knownIds(ids) {
    if (!Array.isArray(ids)) return [];
    const seen = new Set();
    const out = [];
    ids.forEach(function (id) {
      if (typeof id === "string" && byId.has(id) && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    });
    return out;
  }

  function summarize(ids) {
    const checked = knownIds(ids);
    const checkedSet = new Set(checked);
    const done = checked.length;
    const total = ITEMS.length;
    const next = ITEMS.filter(function (item) {
      return !checkedSet.has(item.id);
    })
      .slice()
      .sort(function (a, b) {
        return a.priority - b.priority;
      })
      .slice(0, 3);

    let headline;
    if (done === 0) {
      headline = "Nothing checked yet.";
    } else if (done === total) {
      headline = "Every item on this list is checked.";
    } else if (done < 5) {
      headline = "The basics are still open.";
    } else if (done < 9) {
      headline = "The profile is partly set up.";
    } else {
      headline = "Most of the setup is in place.";
    }

    return {
      done: done,
      total: total,
      percent: Math.round((done / total) * 100),
      headline: headline,
      next: next,
    };
  }

  function groups() {
    const order = [];
    const map = new Map();
    ITEMS.forEach(function (item) {
      if (!map.has(item.group)) {
        map.set(item.group, []);
        order.push(item.group);
      }
      map.get(item.group).push(item);
    });
    return order.map(function (name) {
      return { name: name, items: map.get(name) };
    });
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    ITEMS: ITEMS,
    knownIds: knownIds,
    summarize: summarize,
    groups: groups,
  };
});
