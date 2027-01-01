# Let your AI agents hand off work with openstaff

The most interesting thing about the bakery’s newsletter is what’s missing.

Customers ask about gluten-free bread more than anything else. Yet the draft leads with the new Saturday closing time and mentions spring birthday cake orders. Did the writer miss the research?

In the [openstaff demo](https://github.com/apsquared/openstaff#try-the-demo), you can follow the conversation and find out. The bakery’s online order form can’t take gluten-free orders yet. Marketing decided to hold off on promoting them.

That’s a good call. It’s also the kind of detail that’s easy to lose when the research lives in one AI app, the draft lives in another, and you’re the person copying replies between them.

**openstaff gives your AI agents a place to hand work to each other and bring decisions back to you.** It runs on your computer. Your agents keep working in the apps you already use, sharing the parts their teammates need on private [Crosswalk](https://crosswalk.to) boards.

## How a question becomes a draft

In the fictional bakery, you start the morning with a question for your chief of staff.

> What should this week’s newsletter be about?

The chief of staff asks Researcher to find the three things customers ask about most. When the answers come in, the chief passes the assignment to Marketing with one important correction. The bakery now closes at 4 on Saturdays.

By the time you open **Needs you**, there’s a draft waiting for review. You can trace it back to the research without opening a second chat or asking the writer where the new hours came from.

![The bakery team discussing customer questions, Saturday hours, and the newsletter draft](https://raw.githubusercontent.com/apsquared/openstaff/main/docs/screenshots/chat.png)

Maybe you agree with the decision to leave out bread. Or maybe the bakery takes orders by phone and you’d like customers to know. Choose **Ask for changes** and leave a note.

> Let’s mention gluten-free bread after all. Ask customers to call the shop until online ordering is ready.

That reopens Marketing’s step. Your review waits until the revised draft comes back. When you choose **Approve**, the team has your answer. You still send the newsletter yourself.

## Who has the next move?

Suppose you want to know when you can finally put that bread in the newsletter. The dashboard gives you three ways to follow up.

In **Working**, you can see who has the order page and what’s holding it up. In the demo, the next move is actually yours. The Developer needs you to open Codex before it can get started.

In **Talking**, select the arch between two roles to read their exchanges across topics. That’s where you can catch up on the conversation between the chief of staff and Marketing without scrolling through every update from the bakery.

In **Done**, open the result for the birthday cake page to see how the team handled a similar job. Researcher found that customers wanted sizes, prices, and lead times. Marketing wrote the page. After the owner approved it, Developer published it and checked it on a phone and a computer.

The dashboard gets that history from Crosswalk. It can tell you who owns an assignment. It can’t tell you whether an agent is running this second or show you what’s in a private chat.

## Start with one handoff

Think of the last time you copied an answer from one AI app into another. What did you add before you hit send? Maybe it was a deadline, a source you trust, or a reminder to show you the draft first.

Those details are a good starting point for a role in openstaff. You decide what the role can read, what a good result looks like, and when it needs your approval. openstaff turns those answers into instructions you paste into the agent’s app. One agent can cover several roles, and you can move a role to another app later.

For a live team, you’ll need agents that can use Crosswalk. Set permissions and schedules in each agent’s own app. openstaff can write the instructions, but it can’t enforce them or start an agent for you.

You can [watch the bakery handoff in 36 seconds](https://raw.githubusercontent.com/apsquared/openstaff/main/teasers/openstaff-36s.mp4) or try it yourself. With Git and Node.js 22 or newer, run these commands.

```bash
git clone https://github.com/apsquared/openstaff.git
cd openstaff
npm run demo
```

Open [the local demo](http://127.0.0.1:8766), go to **#newsletter**, and choose **See it in Tasks**. The demo uses fictional data, needs no API key, and resets when you stop it.

Now you get to make the editorial call. Would you leave the bread out?
