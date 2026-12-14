// Model of eslint-plugin-express-security/no-x-powered-by-header (CWE-200).
// `const app = express()` still sends `X-Powered-By: Express` unless the same
// app calls disable('x-powered-by') (any letter case) or set('x-powered-by',
// false), or the file mounts helmet with its default removal still on
// (helmet(), helmet({other options}), helmet.hidePoweredBy()). Reported:
// nothing handles it, set(..., true), disabling another setting, helmet with
// xPoweredBy/hidePoweredBy false, and disabling the header on a different app.
// helmet mounted on a different app does not cover this one; helmet held in a
// variable is unknown, so the rule abstains for the file.
// A file with no express import is not an Express app.
module no_x_powered_by_header {
  type Handling =
    | Nothing | Disable | DisableUpper | SetFalse | SetTrue | DisableOther
    | HelmetDefault | HelmetOtherOpt | HelmetHidePoweredBy | HelmetXOff | HelmetHideOff
    | OtherAppDisable | HelmetOtherApp | HelmetInVariable
  type Ctx = Import | Require | NoExpress

  pure def handled(h: Handling): bool =
    h == Disable or h == DisableUpper or h == SetFalse
    or h == HelmetDefault or h == HelmetOtherOpt or h == HelmetHidePoweredBy
    or h == HelmetInVariable

  var h: Handling
  var ctx: Ctx
  var verdict: bool

  action step = {
    nondet hh = Set(Nothing, Disable, DisableUpper, SetFalse, SetTrue, DisableOther,
                    HelmetDefault, HelmetOtherOpt, HelmetHidePoweredBy, HelmetXOff, HelmetHideOff,
                    OtherAppDisable, HelmetOtherApp, HelmetInVariable).oneOf()
    nondet x = Set(Import, Require, NoExpress).oneOf()
    all { h' = hh, ctx' = x, verdict' = (x != NoExpress and not(handled(hh))) }
  }

  action init = step
}
