# The Writing Room's guide

These pages and the sections of the [README](../README.md) are the docs at [writingroom.studio/docs](https://writingroom.studio/docs/). The site makes them from the published package on each release, so what it shows is always the released version, and what is here may be ahead of it.

The pages, in the order the site lists them, after the README's sections:

1. [Document types](./document-types.md)
2. [Schema](./schema.md)
3. [Scheduling](./scheduling.md)
4. [Sorting a pasted piece (experimental)](./sorting.md)
5. [Preview on your site](./preview.md)
6. [Troubleshooting](./troubleshooting.md)
7. [Compatibility](./compatibility.md)

## Adding or changing a page

- **This list is what the site publishes, and its order.** A file in this folder that isn't listed here stops the site's import, so add a new page to the list.
- **A page's address comes from its title.** `# Document types` is `/docs/document-types/`, whatever the file is called. Changing a title moves the page.
- **One `#` title, then `##` sections.** Link to another page by its file (`./sorting.md#what-a-writer-sees`) and to the README by `../README.md#install`: the site turns both into links between its own pages.
- **The README links here by the site's address**, because npm shows the README and doesn't follow links into the package.
