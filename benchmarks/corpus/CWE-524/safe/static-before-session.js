// CWE-524: static assets mounted before session middleware
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-21
// This MUST NOT be detected
// Static files are served before the session middleware runs, so they carry
// no session lookup and no Set-Cookie header and stay cacheable.
const express = require('express');
const session = require('express-session');

const app = express();
app.disable('x-powered-by');
app.use(express.static('public'));
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  }),
);

module.exports = app;
