---
title: "How Engineering Organizations Should Adopt AI Agents"
excerpt: "Coding agents help people write code faster, but the code still has to be reviewed, released and supported. This post describes how I'd roll agents out across an engineering organization: one system at a time, with the review and release work funded alongside the tools, and with a plan for the first ninety days."
date: "2026-12-25"
tags: ["agentic-engineering", "artificial-intelligence", "engineering-leadership", "engineering-culture", "developer-tools"]
published: true
---

In June 2025, a mid-sized software company set a goal of using AI to double the number of pull requests its engineers merged each month, within a year. It paid for the tools without usage limits. Researchers from Carnegie Mellon, Stanford and elsewhere have since studied what happened, using data from 802 developers and 196,212 pull requests.

The company got there in the tenth month, though the researchers' main estimate of the part tied to AI use is smaller, at about 1.5 times. The gains were gradual. Output rose about 12% when a developer first started using the tools, and it kept climbing the more they used them. Revert rates stayed flat. At the same time, the number of pull requests each reviewer handled doubled, and within months automated review was covering more changes than human review was.

I find this study useful because it shows how much of the work happens outside the editor. Someone still has to decide what to build, review the change, release it, support it in production, and roll it back if it's wrong. When the amount of code grows quickly, those steps have to grow too, or changes start waiting in line for them.

My main advice is to give agents more work only as fast as the organization can review, release and support it. The rest of this post is about how to do that.

## Plan system by system

In the same study, the gains were larger in repositories created since 2022 and barely showed up in older ones. The study doesn't settle why, but it suggests that one goal won't fit every system.

I'd plan for each system separately. A new internal tool and an older system that many teams depend on can belong to the same group and be ready for very different things. For each system, I'd ask:

1. Can the tests catch a bad change without a person looking? They need to be trusted, and fast enough for an agent to run on every attempt.
2. Can we undo a bad change in minutes, and have we done it recently?
3. Is there a named owner who understands the system and gets the page when it breaks?
4. Are the important rules written down where an agent will read them?

The answers decide how much an agent is allowed to do there. I'd use four levels.

| Level | What agents can do | What the system needs first |
|---|---|---|
| **Assist** | Explain, suggest and draft while an engineer does the work | Nothing extra, so everyone can start here |
| **Supervised** | Complete a well-defined task and open a PR for a person to review | Trusted tests, a named owner, written rules |
| **Bounded** | Merge certain low-risk changes without a person reading them first | Fast rollback, risk rules enforced by CI, three months of clean audits |
| **Unattended** | Find work and start it without being asked | All of the above, a spending limit, and monitoring that has caught a bad change before |

By audit I mean something small. Once a week, the owner or someone they choose picks a few agent-written changes that have already merged and reads them in full. If they find something they would have stopped, the system goes back a level until the cause is fixed.

I'd let the owner decide when a system is ready to move up, and I wouldn't set a target for how many systems reach each level. A target would push people to move up before the tests and rollback are ready.

These levels apply to a whole system. Individual changes inside it still carry different amounts of risk, and I wrote about sorting those in [an earlier post on human review](/blog/how-much-human-review-is-enough). The setup for enforcing the rules is in [the post on policy as code](/blog/policy-as-code-for-coding-agents).

## Ask what happens if the volume doubles

Before expanding agent use in a system, I'd do a short exercise. Follow its changes from an open PR to production, look at last month's numbers for each step, and ask the person who runs that step what would happen if they doubled.

- Who would review the extra PRs, and what would they stop doing to make time?
- How long would CI take, and what would it cost?
- Are there security or compliance reviews, and how many can that team handle in a week?
- Could we release more often, or would each release get bigger?
- If the rate of problems per change stayed the same, could the on-call rotation handle the extra work?

The first step that couldn't keep up is where I'd start. In the study above it was review, since each reviewer ended up with twice as many PRs. It may be something else for you. If security review turns out to be the slowest step, for example, that team needs help before anyone needs more agents.

## Invest in the steps around the code

It's natural for an AI budget to go to licenses and usage. I'd want every request for more of either to also say which step will handle the extra output and what that step needs. In most cases I'd expect one of these:

- Faster tests that people trust
- A rollback process that works the same way for every service
- Isolated environments where an agent can run the system safely
- Time for review that is planned into the week

DORA, Google Cloud's research program, points the same way. Its survey of almost 5,000 people found that the benefits of AI are larger in organizations with good internal platforms, small batches and strong version control, among other things.

Two companies that have written about their own agents describe something similar. Stripe merges more than 1,300 pull requests a week that were written by agents and reviewed by people. Those agents work in the same development environments that Stripe built for its engineers "long before LLM coding agents existed." Spotify credits work it did years ago on standards, its developer portal, and a system for making the same change across many repositories. Those are their own accounts, and both companies are much larger than most. Still, in both cases the groundwork was there before the agents were.

## Give people time and clear guidance

In the study, output barely changed when the goal was announced. It changed when individual developers started using the tools, and it grew as they kept using them. The researchers are careful to say that nobody was randomly assigned, so this isn't proof. It does suggest that an announcement alone doesn't do much, and that people need time to practice.

I'd set aside that time explicitly and write a one-page guide to go with it. It should say which tools are approved, what data can and can't go into them, and who is responsible for the result. My answer to the last one is that the engineer who opens the PR is responsible, whatever wrote the code. DORA's research also lists a clear, well-communicated position on AI as one of the things that increases its benefits.

I'd look at usage numbers too, mainly to find out who needs help. Low usage on a team might mean that nobody has shown them how to start, or that their tests take an hour, or that the tools don't suit their work yet. Each of those needs a different response, and you only find out by asking. I wouldn't use the numbers to evaluate people.

## Show people where it can help

Researchers at INSEAD and Harvard Business School ran a field experiment that is useful to know about when planning training. It followed 515 startups. All of them got access to AI models, credits to use them, and technical training. One randomly chosen group also saw case studies of how other companies had reorganized their work around AI, while the rest attended general workshops on entrepreneurship. The group that saw the case studies found 44% more ways to use AI. This is a working paper about startups, so I wouldn't assume the same number applies to a large organization.

What I'd borrow is the idea of using real examples. Pick one workflow, from the first request to running in production, and go through it with the people who do the work. For each step, ask why it's there. Some steps exist because writing code used to take a long time, and those can probably be simplified. Others protect customers, and those may need more support as the volume grows. The people doing the work will usually know which is which.

## Keep developing engineers

Reviewing a change well takes experience, and a lot of that experience comes from writing and debugging code. If agents take over most of that work, newer engineers need other ways to build the same judgment.

Anthropic ran a randomized trial with 52 mostly junior engineers who were learning an unfamiliar library. The group using an AI assistant averaged 50% on a quiz afterward, compared with 67% for the group without it. Scores also varied with how people used the assistant. Those who asked it conceptual questions and worked through errors themselves were among the higher scorers. It was a small study, and the quiz came right after the task, so it can't tell us about the long term.

I'd plan for this directly. Give newer engineers ownership of a real system with an experienced engineer supporting them. Ask them to explain a change in their own words before it merges. Encourage them to use the assistant to understand the code as well as to write it.

## Decide how to measure it before you start

It can get harder to measure the effect of AI once everyone is using it. METR, a research nonprofit, ran into this when it followed up on an earlier study. A growing share of developers didn't want to do half their work without AI, and 30% to 50% said they had kept some tasks out of the study for that reason. For that and other reasons, METR described the resulting data as an unreliable signal.

Most teams already use these tools to some degree, so the baseline won't be perfect. I'd still record one before expanding, using a few numbers for each system:

- How long it takes to go from deciding on something to customers using it
- What share of merged changes a person reviewed, compared with what that system's level calls for
- How many bugs and incidents came from a merged change
- How long it takes to undo a bad change
- How many of the features shipped are still being used after 90 days

I left out lines of code and number of pull requests on purpose. They measure volume, and I'm more interested in results.

## A plan for the first ninety days

1. **Weeks 1 and 2.** Record the baseline, publish the one-page guide, and make the Assist level available to everyone.
2. **Weeks 3 and 4.** Choose two systems, one recent and one older. Answer the four questions for each, and work through what would happen if the volume doubled.
3. **Month 2.** Fix the first step that couldn't keep up. Move the system that's ready to Supervised. For the other, ask the owner to list the behavior that must not change, and use agents to help write the missing tests from that list.
4. **Month 3.** Compare the results with the baseline. Decide whether each system moves up, stays, or goes back, and share what didn't work along with what did.

No system will reach Bounded in this period, because that takes three months of clean audits. Two systems may also seem like a slow start for a large organization. I'd expect it to speed up from there, since the test setup, the rollback process and the review rules can be reused by the next teams.

## What I'm less sure about

Most of the research here is new. The study I opened with is a preprint about one company that was already enthusiastic about AI, and pull requests are only a rough measure of productivity. The startup experiment is a working paper.

I may also be putting too much weight on human review. In that study, automated review took on a larger share, more of the human reviews were approvals without comments, and revert rates still didn't rise. If your own audits stay clean while people read fewer changes, that's a good reason to rely more on automated review there.

I also wouldn't want anyone to read this as a reason to wait. If the benefits do grow with practice, then starting early matters, and that's why the first level has no requirements. If you're deciding where to begin, pick one system this week and ask its owner what would happen if the number of changes doubled.

---

## References

- [AI Writes Faster Than Humans Can Review](https://arxiv.org/abs/2607.01904) - He et al., the study of one company's goal to double merged pull requests (preprint, version 4, December 2026)
- [DORA AI Capabilities Model](https://cloud.google.com/blog/products/ai-machine-learning/introducing-doras-inaugural-ai-capabilities-model) - the practices that increase the benefits of AI
- [Stripe: Minions, Part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) - how Stripe's agents work and the environments they run in
- [Spotify: Coding Is No Longer the Constraint](https://engineering.atspotify.com/2026/6/code-with-claude-coding-is-no-longer-the-constraint) - the earlier work Spotify credits
- [Mapping AI into Production](https://www.insead.edu/faculty-research/publications/working-papers/mapping-ai-production-a-field-experiment-firm) - the experiment with 515 startups (working paper), and [a summary from Harvard](https://aiinstitute.hbs.edu/everyone-has-ai-which-firms-are-going-to-win/) of what each group received
- [How AI Assistance Impacts the Formation of Coding Skills](https://www.anthropic.com/research/AI-assistance-coding-skills) - Anthropic's trial with 52 engineers
- [METR: Changing Our Developer Productivity Experiment](https://metr.org/blog/2026-02-24-uplift-update/) - why the effect is getting harder to measure
- [How Much Human Review Is Enough When Agents Write the Code?](/blog/how-much-human-review-is-enough) - deciding which changes need a careful read
- [Policy as Code for Coding Agents](/blog/policy-as-code-for-coding-agents) - enforcing the rules in the repository
