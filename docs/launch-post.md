# Launch post (draft)

Status: draft, not published. Fill in the URL once the site is live, and settle the name first (see "Trademark" in docs/PROGRESS.md).

---

## Title options

- Magento 2 architecture, animated: 30 step-by-step lessons
- I drew Magento's request lifecycle, plugin chain and EAV tables so you can see how they fit together

## Post

Magento 2 is hard to learn from the outside. The concepts aren't exotic: DI, interceptors, an ORM, a layout system. What's hard is that they're spread across XML files in hundreds of modules, and most explanations either stay vague or assume you already know where to look.

So I built **[NAME]** ([URL]): animated, step-by-step lessons on how Magento 2 actually works, aimed at developers who know Laravel, Symfony or Spring and are new to Magento.

What's in it:

- **30 lessons in 9 chapters**: the request from `pub/index.php` to the response, areas and routers, REST and GraphQL, the ObjectManager and `di.xml`, factories and proxies, plugins, events, service contracts, resource models, declarative schema, EAV, layout XML, RequireJS, UI components, themes and Hyvä, scopes, indexers, caching and Varnish, queues and cron, admin ACL, quote to order, totals collectors, payment and shipping, and two capstones that follow one add-to-cart click and one product page through the whole stack.
- **Every step is a diagram that moves.** Step forward and back with the arrow keys, or press Space to autoplay.
- **Checked against real source.** Every class name, method, sort order and call order was checked against the Magento Open Source 2.4.7 tag, and each lesson lists the files it was checked against. If something is wrong, each step has a "Report an error" link.
- **Two playgrounds**: a plugin-chain simulator (add before, around and after plugins with sort orders and see the real call order and return value) and an EAV explorer that shows the SQL a product collection generates.
- **A quiz for every lesson**, a glossary and a cheat sheet, plus Ctrl+K search.

It's free, has no sign-up and no tracking, and is open source (code under MIT, content under CC BY-SA).

Feedback is very welcome, especially from people who know Magento well and can spot the places where I simplified too much.

---

## Short version (social)

Magento 2 architecture, animated: 30 step-by-step lessons from `pub/index.php` to checkout. Plugins, DI, EAV, layout, caching and more, all checked against the 2.4.7 source. Free and open source. [URL]

## Where to post

- r/Magento, Magento Stack Exchange meta (if allowed), the Magento community Slack, Hyvä community channels
- Hacker News "Show HN" (Show HN: Magento 2 architecture, animated)
- dev.to or a personal blog, with a GIF of the plugin-chain lesson

Not affiliated with Adobe; keep the disclaimer in any post that uses the name.
