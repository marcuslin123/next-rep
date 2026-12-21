# Next Rep

Next Rep is a post-call sales coach that helps me leave each review with **one thing to keep doing** and **one change to try on the next call**.

[Try the 27-second cold call demo](https://marcuslin123.github.io/next-rep/)

## Why I built it

When a prospect says they already use a competitor, it’s tempting to jump straight into a pitch. I wanted a way to catch moments like that while the conversation was still fresh. I also wanted to notice the questions and pauses that worked so I could repeat them deliberately.

I built Next Rep around self-assessment first. Before I see AI feedback, I can listen back and explain what I was thinking. The recording captures my delivery. My notes capture why I changed direction or hesitated.

I left out numerical scores and a call archive. What I want in front of me before I dial again is a specific behavior I can practice.

## How it works

1. **Listen back.** Replay the recording and listen for how the rep phrases questions, handles objections and leaves room for the prospect to answer.
2. **Reflect first.** Write down what went well, what you’d change and any context the recording misses.
3. **Get a second opinion.** Select **Get feedback** to compare your notes with the coach’s take. Replay the cited moments and consider an alternative response. You can also finish with your own takeaways.
4. **Plan the next call.** Edit the **Keep doing** and **Try next** reminders. In my personal version, those reminders and a short, editable summary of recurring habits carry into the next review.

## What to listen for in the demo

At **0:07**, Chris says the team already uses a competitor. At **0:13**, Morgan starts listing features. What would you ask instead?

| Keep doing | Try next |
| --- | --- |
| Open with a question about how the team handles expense reports today. | Before pitching, ask “What works well with your current setup, and what would you change?” |

## What’s in this repository

The [live demo](https://marcuslin123.github.io/next-rep/) runs on GitHub Pages using the HTML, CSS, JavaScript and fictional recording in [docs/](docs/). It uses prepared coaching feedback so you can explore the workflow without uploading a call. Reloading resets the demo.

My personal version runs locally on my Mac. Whisper transcribes the call, audio analysis estimates pace, pauses and pitch, and Qwen drafts feedback on request. The local coaching service, model files and personal recordings stay outside this repository.
