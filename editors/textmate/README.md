# Blood for VS Code

Highlighting, errors, hover text and go to definition for the Blood programming language. Highlighting comes from TextMate (`blood.tmLanguage.json`); the rest comes from `blood lsp`.

Works in VS Code, Cursor, Windsurf, and VSCodium.

## Features

- TextMate syntax highlighting for `.blood` files (keywords, contextual concurrency expressions, raw identifiers, scalars, nested `${...}` interpolation, line-aligned `"""` block strings, `r"..."`/`r#"..."#` raw strings, `b"..."`/`c"..."` literals, `0b`/`0o`/`0x` integer literals, attributes, and `//`/`///` comments).
- Auto-closing brackets and quotes, `//` line-comment toggling, and brace indentation rules.
- Breakpoints in `.blood` files, for a debugger extension ([setup](#debug-a-program)).
- Completion for names, `std` and package paths, fields and methods.
- Errors while you type, hover text, go to definition, outline and workspace symbols, from the `blood lsp` that comes with your compiler.

## Settings

| Setting | Use |
| --- | --- |
| `blood.path` | Full path to `blood`, if it isn't on the `PATH` your editor sees. Set it in your user settings, or in the remote settings for a remote window: a repository can't set it for you |
| `blood.lsp.enabled` | Turn off to keep only highlighting |

**Blood: Restart Language Server** in the command palette starts a new server, for example after `blood update`. The server starts once you trust the folder.

## Install

Both ways start in the root folder of a checkout of this repository.

### Package and install a `.vsix`

```sh
cd editors/textmate
npm ci
npm run package
code --install-extension blood-0.2.0.vsix
```

`npm run package` bundles the language client into `dist/extension.js`, so the `.vsix` has no dependencies.

Substitute `cursor`, `windsurf`, or `codium` for `code` as needed.

### Local symlink (development)

Start VS Code first. It only notices a new link in this folder while it's running.

```sh
(cd editors/textmate && npm ci && npm run build)
ln -s "$(pwd)/editors/textmate" ~/.vscode/extensions/blood
```

Reload the editor window after creating the symlink, and after each `npm run build`.

### Using the grammar elsewhere (Shiki, etc.)

`blood.tmLanguage.json` is a standalone TextMate grammar with scope `source.blood` and can be loaded directly into Shiki or any compatible highlighter. For Sublime Text (which reads XML plist `.tmLanguage` files instead of JSON), see [`editors/sublime/`](../sublime/README.md).

## Debug a program

This extension lets you set breakpoints in `.blood` files. To run a program and stop at them in VS Code, also install [CodeLLDB](https://github.com/vadimcn/codelldb):

```sh
code --install-extension vadimcn.vscode-lldb
```

Open the folder that holds your program's `package.blood` and add two files to it. `.vscode/tasks.json` builds the program with its symbols:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "blood build",
      "type": "process",
      "command": "blood",
      "args": ["build", "--dev", "--symbols"],
      "problemMatcher": []
    }
  ]
}
```

`.vscode/launch.json` starts it. Replace `hello` with the name of the file that `blood build` writes:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug",
      "type": "lldb",
      "request": "launch",
      "program": "${workspaceFolder}/hello",
      "args": [],
      "preLaunchTask": "blood build"
    }
  ]
}
```

Click to the left of a line number to set a breakpoint, then press F5. F11 steps into a function, F10 goes to the next line, and Shift+F11 returns to the caller.

Keep `--dev`. A release build merges small functions into their callers, so there may be nothing to step into.

The debugger can't show everything yet:

| In the program | In the debugger |
| --- | --- |
| Number, `bool` | Its value |
| Array, struct | Its items or fields |
| Slice, `Vec`, `Map` | Internal fields such as the length, but no list of items |
| `str`, tuple, enum (also `Option` and `Result`), `std.Box` | `<not available>` |
| Some variables, such as a loop variable over structs | Missing from the list |

In a `--dev` build, `dbg("$x")` prints `x` with the file and line, and you can still use `x` afterwards. It works for every type that has `std.Show`. `@derive(std.Show)` adds it to a struct or enum of your own.

Tested with Blood 0.0.22, VS Code 1.151 and CodeLLDB 1.12.3 on Linux x64, in a `--dev` build. On a Mac with Apple silicon, CodeLLDB's debugger passed the same steps without VS Code. It doesn't work on Windows yet, because `--symbols` writes no source lines there.

## License

MIT — see [LICENSE](./LICENSE).
