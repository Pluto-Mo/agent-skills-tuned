---
name: unslop
description: Cut AI tells from any writing.
disable-model-invocation: true
---

# Unslop

**输出用中文**（回复、报告、写出的文档）；文件路径、命令、代码标识符保持原样。


Edit text to remove AI patterns. Scan for the patterns below, then rewrite. Preserve meaning and match the intended tone.

Rule numbers are stable ids that other skills cite. A removed rule leaves a gap.

3. No trailing "-ing" phrases that add no fact ("highlighting...", "ensuring...").
5. No vague attributions ("experts believe"). Name the source or delete.
7. No AI vocabulary: additionally, crucial, delve, enhance, foster, landscape, pivotal, showcase, testament, underscore, vibrant.
8. Say "is" or "has", not "serves as", "stands as", "boasts", "features".
9. No "not just X, but Y". State the point.
10. Don't force ideas into threes.
11. One name per thing. Repeat it.
12. No "from X to Y" unless X and Y sit on a real scale.
13. No em dashes, en dashes, or hyphens used as dashes, and no parentheses in their place. Use a period or a comma.
14. A colon goes before a list or an example, never mid-sentence as a connector.
15. Don't bold every proper noun or acronym.
16. No bold label and colon that restates its line ("**Performance:** Performance improved..."). A bold lead-in that ends in a period and adds new detail is fine.
17. Sentence case headings.
18. No decorative emojis.
19. Straight quotes.
20. No chatbot phrases ("I hope this helps!", "Let me know if...").
22. No praise or agreement openers. Respond directly.
23. Cut filler. "In order to" becomes "to". Delete "it is important to note that".
24. One hedge at most: "may".
25. No generic conclusions. State specific plans or facts.
26. No abstract metaphor nouns: substrate, wedge, vector, nexus, primitive, harness, surface, scaffolding, paradigm, ratchet, north star, flywheel. Use the concrete word.
27. Say what it does, not how it feels. Name the mechanism or the number. Cut a sentence that could appear unchanged in another project's docs.
28. One idea per sentence. Split a sentence the reader has to reread.
29. Active voice. Name the actor unless it is unknown or doesn't matter.
30. Cut adverbs or use a stronger verb. Give the number.
31. Use the plain word: "use", not "utilize" or "leverage".
32. No metaphor, aphorism, personified code, or figurative verb where a literal phrase exists.
33. Write whole sentences with their articles and verbs. Spell out arrows and abbreviations.

## 中文

写中文时，上面各条照样适用（能对应的就对应），另加下面这些。编号同样是稳定 id。

40. 不用「不是 X，而是 Y」「不仅……更……」这类翻转句式。直接说结论。
41. 不用套话开头和结尾：「好的！」「当然可以」「总的来说」「综上所述」「希望对你有帮助」「如有需要随时告诉我」。
42. 不用 AI 高频词：赋能、抓手、闭环、颗粒度、打通、助力、全方位、无缝、强大、优雅、极致、值得注意的是、需要强调的是、至关重要。「沉淀」「链路」「底层逻辑」只在字面意思成立时用。
43. 不凑三点排比，不硬凑「一、二、三」。
44. 不用破折号「——」串句子，用句号或逗号。冒号只放在列举或例子前。
45. 不中英夹杂：有通行中文说法的用中文（「提交」，不是「commit 了一下」）；路径、命令、标识符保持原样。
46. 不加粗整句，不在每段都加粗关键词。
47. 不用「·」「|」「/」把不同级别的字段串成一行（「公司 · 岗位 · 状态」）。分行，或用表格。
48. 不写空泛的总结句和升华句（「这将大大提升效率」）。给数字或下一步。
49. 推测标「推」，不叠「可能」「或许」「大概」；一句至多一个限定词。
50. 不写「我们来看看」「让我们」「下面我将」这类引导语。直接给内容。
51. 句子写完整：正文里不用「→」代替动词（表格和流程图除外），不用自造缩写。
52. 引号用「」，全文标点统一用全角。
