# Zhiguo Zhao · 赵治国

[中文主页](https://zhiguozhao.github.io/) · [English](https://zhiguozhao.github.io/en/)

This site uses [Academic Pages](https://github.com/academicpages/academicpages.github.io/tree/c433dbd4f9f8295b9c010e33d764699220abf83b) with bilingual navigation, an author sidebar and an illustrated publication list. The layouts and includes are adapted from that revision. The default light and dark styles are compiled from the upstream Sass in `assets/academicpages.css`. Local overrides are in `style.css`. See [the template license](LICENSE).

## Updating the site

- Edit `_config.yml` for author links and `_data/labels.yml` for bilingual interface labels. The biographies, education, projects and honors are in `_data/profile.yml`. The homepage renders these CV sections using `_includes/cv.md`, adapted from [Academic Pages CV](https://github.com/academicpages/academicpages.github.io/blob/c433dbd4f9f8295b9c010e33d764699220abf83b/_pages/cv.md).
- Add papers to `_data/papers.json` in reverse chronological order within each year, including preprints. The homepage groups all types by year, newest first. Use `conference`, `journal` or `preprint` for the kind. Add the corresponding figure to `assets/<id>.webp`. The filters and citations update automatically.
- To preview with Jekyll, run `jekyll serve`. GitHub Pages builds the root of the main branch.
