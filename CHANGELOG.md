# Changes

## 0.1.0

First packaged offline version. The original weekly CSV schema is unchanged.

- Use a single HTML file in English or Simplified Chinese. Switch languages without reloading the log.
- Locate every excluded row and each retained blank rating in an exportable review table. Repeated sessions share the first line of their duplicate group.
- Review all pages of flagged rows. The earlier interface only showed the first 100 exclusions.
- Process logs with the same rules from the browser or the Node.js command line.
- Reproduce both output tables from a nine-row synthetic example. Verify the offline build and parser with the test suite.
