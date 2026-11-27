const Twig = require('twig');
const path = require('path');

// Dev bar (assets/scripts/dev-bar.ts): tag the root <section> of every template with the file it comes from,
// so the current slide can tell which template renders it (includes lose their name once rendered).
// Wraps Twig.js' parser, which receives the path and the source of every template, includes comprised.
const contentsDir = path.resolve(__dirname, '../contents');

function tagTemplate(data, templatePath) {
    if (typeof data !== 'string' || !templatePath || data.includes('data-template=')) {
        return data;
    }

    const name = path.relative(contentsDir, templatePath).split(path.sep).join('/');

    return data.replace('<section', `<section data-template="${name}"`);
}

Twig.extend((Twig) => {
    const parse = Twig.Templates.parsers.twig;

    Twig.Templates.registerParser('twig', function (params) {
        params.data = tagTemplate(params.data, params.path);

        return parse.call(this, params);
    });
});

function asset(publicPath, assetPath) {
    const base = (publicPath || '/').replace(/\/+$/, '');
    const rel = String(assetPath).replace(/^\/+/, '');
    return `${base}/${rel}`;
}

module.exports = function (source) {
    const callback = this.async();
    const filePath = this.resourcePath;
    const { publicPath = '/' } = this.getOptions() || {};

    this.addContextDependency(path.join(path.dirname(filePath), 'slides'));

    Twig.cache(false);

    Twig.extendFunction('asset', (assetPath) => asset(publicPath, assetPath));

    Twig.renderFile(filePath, {}, (err, html) => {
        if (err) return callback(err);
        callback(null, `module.exports = () => ${JSON.stringify(html)};`);
    });
};
