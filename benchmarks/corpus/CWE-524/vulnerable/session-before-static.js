// CWE-524: session middleware mounted before static assets
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-21
// This MUST be detected
// Every image, script and stylesheet request runs the session store lookup
// and may set a Set-Cookie header, which makes static responses uncacheable.
const express = require('express');
const session = require('express-session');

const app = express();
app.disable('x-powered-by');
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  }),
);
app.use(express.static('public'));

module.exports = app;
