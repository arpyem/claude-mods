# claude-mods

Mods for Claude Code.

## context-cost

Shows how full the context window is, total tokens used and the estimated session cost, at the
bottom right of the prompt in the desktop app (and at the end of the hint line
in the terminal):

```
13%   5.2M tok   $2.32
```

## Install

At the prompt of a terminal session:

```
/plugin install context-cost --marketplace arpyem/claude-mods
```

From a shell:

```
claude plugin install context-cost --marketplace arpyem/claude-mods
```

In the desktop app: click + next to the prompt box, then Plugins, Add
marketplace with `arpyem/claude-mods`, then Add plugin.

Answer `y` to add the marketplace, then pick the user scope so it loads in
every session.

This repository is private: installing needs read access on GitHub and a git
credential for github.com on that machine (an SSH key, or `gh auth login` then
`gh auth setup-git`).
