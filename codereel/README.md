# CodeReel

Paste Java, watch it run, one line at a time. The call stack, every variable and
every array cell animate as the program executes, and errors show exactly where
and why the program stopped.

It runs **entirely in the browser** (no server, no API calls, no running cost), so it
can be hosted as plain static files.

## Try it

    python3 -m http.server 8000     # from the repo root
    open http://localhost:8000/codereel/

## What Java it understands

int / long / double / boolean / char / String, 1-D arrays, `if` / `else`, `for`,
for-each, `while`, `do-while`, `break` / `continue`, static methods and recursion,
`System.out.print/println/printf`, and a few `Math`, `String`, `Integer` and
`Arrays` helpers.

Not supported yet: classes and objects, generics and collections, 2-D arrays.

## How it works

- `interp.js`: tokenizer, parser and interpreter. Running a program returns a list of
  *steps* (line, call stack, variables, console output), so the UI can play, pause,
  step back and scrub.
- `app.js` / `style.css`: the visualiser. `examples.js`: built-in programs.
- `test.js`: `node codereel/test.js` runs 19 checks, including runtime errors.
