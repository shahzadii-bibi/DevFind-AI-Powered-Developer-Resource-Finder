BEGIN;

INSERT INTO "Category" ("slug", "name") VALUES
  ('online-code-editors', 'Online Code Editors'),
  ('online-compilers', 'Online Compilers'),
  ('ai-coding-assistants', 'AI Coding Assistants'),
  ('documentation-and-learning', 'Documentation and Learning Resources'),
  ('debugging-tools', 'Debugging Tools'),
  ('api-testing-tools', 'API Testing Tools'),
  ('code-formatting-and-validation', 'Code Formatting and Validation'),
  ('database-tools', 'Database Tools'),
  ('design-and-ui-resources', 'Design and UI Resources'),
  ('developer-productivity-tools', 'Developer Productivity Tools');

INSERT INTO "Resource" ("categoryId", "name", "url", "description", "tags")
SELECT category."id", starter."name", starter."url", starter."description", starter."tags"
FROM (VALUES
  ('online-code-editors', 'CodePen', 'https://codepen.io/', 'Build and share HTML, CSS, and JavaScript demos with an editor and a live preview.', ARRAY['HTML', 'CSS', 'JavaScript', 'playground']),
  ('online-code-editors', 'JSFiddle', 'https://jsfiddle.net/', 'Test and share small HTML, CSS, and JavaScript examples in a browser playground.', ARRAY['HTML', 'CSS', 'JavaScript', 'playground']),
  ('online-compilers', 'Programiz Python Online Compiler', 'https://www.programiz.com/python-programming/online-compiler/', 'Write and run Python code in a browser with an editor and output console.', ARRAY['Python', 'online compiler', 'run code']),
  ('online-compilers', 'Compiler Explorer', 'https://godbolt.org/', 'Compile source code in the browser and compare the resulting assembly across compilers and flags.', ARRAY['C++', 'Rust', 'assembly', 'compiler']),
  ('ai-coding-assistants', 'GitHub Copilot', 'https://github.com/features/copilot', 'Get AI code suggestions and chat in supported editors and on GitHub.', ARRAY['AI', 'code completion', 'editor']),
  ('ai-coding-assistants', 'Cursor', 'https://cursor.com/', 'A code editor with AI chat and assistance for working across a codebase.', ARRAY['AI', 'code editor', 'codebase']),
  ('documentation-and-learning', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/', 'Find reference documentation and guides for HTML, CSS, JavaScript, and browser APIs.', ARRAY['JavaScript', 'CSS', 'HTML', 'documentation']),
  ('documentation-and-learning', 'freeCodeCamp', 'https://www.freecodecamp.org/learn', 'Learn programming through interactive lessons, exercises, and projects.', ARRAY['learning', 'practice', 'JavaScript', 'web development']),
  ('debugging-tools', 'Regex101', 'https://regex101.com/', 'Test regular expressions against example text and inspect the pattern explanation and matches.', ARRAY['regex', 'regular expressions', 'debugging']),
  ('debugging-tools', 'Chrome DevTools', 'https://developer.chrome.com/docs/devtools/', 'Read guides for inspecting pages, debugging JavaScript, and analyzing network requests in Chrome.', ARRAY['debugging', 'JavaScript', 'browser', 'network']),
  ('api-testing-tools', 'Postman', 'https://www.postman.com/product/', 'Send API requests, inspect responses, and organize requests into collections.', ARRAY['REST', 'HTTP', 'API testing', 'collections']),
  ('api-testing-tools', 'Hoppscotch', 'https://hoppscotch.io/', 'Send and inspect API requests in a browser-based client with support for REST and other protocols.', ARRAY['REST', 'HTTP', 'API testing', 'browser']),
  ('code-formatting-and-validation', 'Prettier Playground', 'https://prettier.io/playground/', 'Paste a code sample, choose formatting options, and preview the result.', ARRAY['formatting', 'JavaScript', 'CSS', 'JSON']),
  ('code-formatting-and-validation', 'W3C Markup Validation Service', 'https://validator.w3.org/', 'Validate markup from a URL, an uploaded file, or pasted source.', ARRAY['HTML', 'markup', 'validation']),
  ('database-tools', 'SQLBolt', 'https://sqlbolt.com/', 'Learn SQL by writing queries in interactive browser exercises.', ARRAY['SQL', 'database', 'practice', 'learning']),
  ('database-tools', 'SQLite Online', 'https://sqliteonline.com/', 'Write and run SQL queries in a browser-based SQL editor.', ARRAY['SQL', 'SQLite', 'database', 'query']),
  ('design-and-ui-resources', 'CSS Gradient', 'https://cssgradient.io/', 'Build linear and radial gradients visually and copy the generated CSS.', ARRAY['CSS', 'gradient', 'UI', 'design']),
  ('design-and-ui-resources', 'Figma', 'https://www.figma.com/', 'Design interfaces and collaborate on prototypes in a shared workspace.', ARRAY['UI', 'design', 'prototyping']),
  ('developer-productivity-tools', 'DevDocs', 'https://devdocs.io/', 'Search reference documentation for programming languages and libraries from a single interface.', ARRAY['documentation', 'search', 'reference']),
  ('developer-productivity-tools', 'Crontab Guru', 'https://crontab.guru/', 'Edit cron schedule expressions and read a plain-language description of when they run.', ARRAY['cron', 'scheduling', 'productivity'])
) AS starter("slug", "name", "url", "description", "tags")
JOIN "Category" AS category ON category."slug" = starter."slug";

COMMIT;
