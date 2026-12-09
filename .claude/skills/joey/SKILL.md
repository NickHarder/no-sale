---
name: joey
description: A silly way to ask for a status update. The owner types /joey, which asks "How you doin'?", and the answer is a few plain lines on where the work stands, in chat. Use when the owner types /joey, alone or with a few words on what they ask about.
disable-model-invocation: true
metadata:
  version: "1.1.0"
---

# Joey: how you doin'?

The owner typed `/joey`, a silly way to ask "How you doin'?" and get a status update. Open the
answer in chat with this picture in a code block, every character and every line as it is here:

```
⠀⡀⠀⠀⠀⠀⠀⠀⠀⢠⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠻⣅⡛⢿⠶⣄⣸⠄⠠⡐⢄⢢⡐⡰⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⠛⠃⢀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⢳⡉⠐⠛⢿⡆⠐⢈⠜⣢⠱⣅⠃⠆
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠁⢠⣾⣿⣿⣿⣶⣶⣴⡢⣄⣀⡀⠀⠀⠀⠡⠀⠀⠘⣁⣦⡄⠎⣵⣟⡬⡡⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⢰⣿⣿⣿⣿⣿⣿⣿⣿⣿⢯⣗⢧⡲⠄⠀⠀⠀⠀⠀⠀⠈⠻⠆⣻⣯⢾⡕⠠
⠀⠀⠀⠀⠀⠀⠀⠀⢀⣿⣿⣿⣿⣿⣿⣿⣿⣿⢯⣟⣼⣧⢗⠂⠀⠀⠀⠀⠀⠀⠀⠀⠰⡹⣏⣿⣌⠡
⠀⠀⠀⠀⠀⠀⠀⠀⣨⣍⣈⢹⣿⣟⠋⠛⠛⠛⠛⢮⣷⡾⣫⡄⠀⠀⠀⠀⠀⠀⠀⠀⠀⣑⠬⡜⠆⡑
⠀⠀⠀⠀⠀⠀⠀⠀⣼⢛⡋⣼⣿⡃⢀⠐⠾⠕⢢⠌⡍⢷⡳⢿⣦⠀⠀⠀⠀⠀⠀⠀⠀⣼⡐⣎⠁⡀
⠀⠀⠀⠀⠀⠀⠀⢰⣿⣿⣴⣿⣿⣳⣌⡞⣖⣚⡴⣻⣜⡷⣫⢟⡥⠀⠀⢀⣠⣄⡀⠀⢀⣞⡱⢮⡁⠔
⠀⠀⠀⠀⠀⠀⠀⣾⡟⢻⡿⠻⠷⠷⢺⣿⣿⣿⣿⡷⣏⢾⡱⢯⡗⠀⣴⡟⣉⣾⡷⠀⣼⡾⣽⣟⠡⢌
⠀⠀⠀⠀⠀⠀⠀⢻⣴⡿⣷⣶⣤⣶⣿⣱⡿⣟⣧⢟⡼⣣⠽⡶⢹⡟⣯⣱⣞⡼⠀⣸⣿⣽⣶⣿⢃⠎
⠀⠀⠀⠀⠀⠀⠀⢸⣿⣷⢿⡾⣥⣛⡣⢯⣷⢻⣼⢫⡞⡵⢯⣱⢳⡚⡵⡋⠋⠀⣴⣰⣿⡻⣟⣾⠭⡘
⡔⠠⠀⠀⣀⣤⣤⡌⣿⣿⣷⣾⣝⣻⣽⢿⠞⡯⣝⣣⢏⡳⢣⢎⡥⢳⡽⠁⢠⣼⡛⣷⢯⣟⣽⡾⢯⡵
⣠⠴⠾⠝⠣⠛⣍⢣⣼⣿⡿⣟⢯⠟⡾⣋⠽⢜⠲⣑⢪⡑⣣⠞⣌⠷⣞⣶⠿⠿⠟⠿⢻⠾⣯⠿⢣⢽
⣧⠟⡀⠀⢀⡘⣯⠐⢪⡁⢐⡈⠀⠋⠴⡁⠞⣨⠱⠤⢣⡜⢥⡺⣜⡻⣼⠹⣶⡘⡘⢖⣡⠒⢤⠐⣣⢾
⠀⢻⣇⡞⣵⡿⡁⠎⠁⠄⢿⣿⣷⣆⠐⠈⢡⡐⢦⣙⢧⡸⣎⠷⣭⢳⡽⠀⠈⢷⡉⠞⣠⠙⢦⡉⢴⢋
⣰⠦⢟⡛⠉⠤⠙⠆⠀⠀⢸⣿⣿⣿⣷⣖⣢⠹⣌⢯⡲⣟⣭⢟⡾⠁⠀⠀⠀⠀⢳⣄⠀⠈⠀⠀⢨⣎
⣤⠶⠭⠒⠉⠀⠀⠀⠀⠀⠈⠿⣿⣿⣿⣿⣿⢻⣬⢷⡻⣼⢎⠇⣂⢉⣤⠆⠀⠀⠈⠻⣿⣖⠢⣤⣰⣉
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢻⣿⣿⣿⣿⣿⣷⣿⣶⣿⣾⣿⣿⣿⣵⠆⠀⠀⠀⠀⢈⡙⠓⠈⠹⢟

       HOW YOU DOIN'?
```

Then answer the way a friend would, in at most five short lines and plain words: what got done,
what is cooking, what needs the owner. Leave out what did not change, and any heading or list. A
number comes from `make status` or git, never from memory; with none worth saying, say none. Words
after `/joey` say what to talk about most. The full report is the `status` skill's: `/status`.
