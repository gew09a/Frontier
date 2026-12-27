# Frontier

Playable builds of the game. The newest one is always in [`builds/windows`](builds/windows); `builds/windows/app/version.txt` says which it is.

## Play

You need Windows 10 or 11 (64-bit), a recent Chrome or Edge, a real graphics card and about 400 MB of space. Nothing has to be installed.

1. On this page click the green **Code** button, then **Download ZIP**.
2. Right click the zip file, choose **Extract All**. Do not start the game from inside the zip.
3. In the new folder open `builds`, then `windows`, and double click **Play Frontier**.
4. If Windows says "Windows protected your PC": **More info**, then **Run anyway**. The game has no paid signature.
5. A black window opens, and after up to a minute the game in your browser. Leave the black window open while you play.

Your characters stay on your computer, in `%LOCALAPPDATA%\Frontier`. A newer build goes on with them.

## It does not start?

Should your Windows lack a part from Microsoft (the Visual C++ runtime) or not let the game write its files, the black window says so and asks before it does anything about it. You do not need to start the game as administrator.

With any other trouble the black window says why and writes a file `problem.txt` beside "Play Frontier". Please send that file along.

Every build here is started once on a real Windows machine by GitHub (the "Windows" check beside the newest commit): it makes a character, walks into the world, stops, and starts again. It is also started by a plain user without administrator rights, and on a Windows without Visual C++.

## The code

This branch holds the finished game and no code. The code is in the branch [`source`](https://github.com/gew09a/Frontier/tree/source).

Would you, or a Claude of yours, like to build something for it? Start with [`GUEST.md`](https://github.com/gew09a/Frontier/blob/source/GUEST.md): what there is to do, which files are yours, and how to hand it in.
