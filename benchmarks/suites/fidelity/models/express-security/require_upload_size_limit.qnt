// Model of eslint-plugin-express-security/require-upload-size-limit (CWE-770).
// An upload parser built from multer, express-fileupload, busboy or formidable
// must cap one file's size: limits.fileSize for the first three, maxFileSize
// for formidable. Reported when the options argument is provably missing the
// cap: no argument, {}, only other keys, the other package's cap spelling, or
// limits without fileSize. Safe: the right cap, and any options the rule
// cannot read (a spread, a variable). A local function that merely shares the
// package's name is not the package.
module require_upload_size_limit {
  type Pkg = Multer | Fileupload | Busboy | Formidable | IncomingForm | Local
  type Opts = None | Empty | OtherKey | Cap | WrongCap | LimitsNoSize | Spread | Var

  pure def bound(p: Pkg): bool = p != Local
  pure def provablyUncapped(o: Opts): bool =
    o == None or o == Empty or o == OtherKey or o == WrongCap or o == LimitsNoSize

  var pkg: Pkg
  var opts: Opts
  var verdict: bool

  action step = {
    nondet p = Set(Multer, Fileupload, Busboy, Formidable, IncomingForm, Local).oneOf()
    nondet o = Set(None, Empty, OtherKey, Cap, WrongCap, LimitsNoSize, Spread, Var).oneOf()
    all { pkg' = p, opts' = o, verdict' = (bound(p) and provablyUncapped(o)) }
  }

  action init = step
}
