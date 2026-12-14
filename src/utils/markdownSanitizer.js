const marked = require("marked");
const sanitizeHtml = require("sanitize-html");
const TurndownService = require("turndown");

function sanitizeMarkdownContent(markdownContent) {
    const turndownService = new TurndownService();
    const convertedHtml = marked.parse(markdownContent);
    const sanitizedHtml = sanitizeHtml(convertedHtml, {
        allowedTags: sanitizeHtml.defaults.allowedTags
    });
    return turndownService.turndown(sanitizedHtml);
}

module.exports = sanitizeMarkdownContent;
