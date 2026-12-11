# GLOSSARY.md 格式

## 结构

下面是格式示例：代码名是占位，不是任何项目的事实，写真词条前先查代码。

```md
# 术语表

{一两句话：这个项目是什么。产品概念的定义以世界模型为准：shell/specs/CAREER_WORLD.md}

## 网申引擎

**申请**（代码：`application`；界面：「投递」）：
一个岗位 × 一个简历版本 × 一组填过的答案。见世界模型 §3.1。
_别用_：投递记录、任务、job

**流程运行**（代码：`run`；界面：不出现）：
申请里的一段：引擎为一份申请跑的一次开页到提交。一份申请可以有多次。
_别用_：申请、任务

## 岗位库

**岗位**（代码：`job`；界面：「岗位」）：
……
```

每个词条三处对齐：产品词是标题，括号里写代码名和界面字；三处一致就只写一个。界面上不出现的概念写「界面：不出现」。

## 规则

- **Be opinionated.** 当多个词指向同一概念时，选出最好的那个，并把其他词列在 `_别用_` 下。
- **Keep definitions tight.** 最多一两句话。定义它是什么，而不是它做什么。
- **Only include terms specific to this project's context.** 一般编程概念（timeouts、error types、utility patterns）不属于这里，即使项目大量使用它们。添加 term 前先问：这是该 context 独有的概念，还是通用编程概念？只有前者属于这里。
- **Group terms under subheadings** when natural clusters emerge. 如果所有 terms 都属于一个 cohesive area，平铺列表也可以。

## 单 context 与多 context repos

**Single context（多数 repos）：** root 下一个 `GLOSSARY.md`。

**Multiple contexts：** root 下一个 `GLOSSARY-MAP.md`，列出 contexts、它们的位置和彼此关系：

```md
# Glossary Map

## Contexts

- [Ordering](./src/ordering/GLOSSARY.md) - receives and tracks customer orders
- [Billing](./src/billing/GLOSSARY.md) - generates invoices and processes payments
- [Fulfillment](./src/fulfillment/GLOSSARY.md) - manages warehouse picking and shipping

## Relationships

- **Ordering -> Fulfillment**: Ordering emits `OrderPlaced` events; Fulfillment consumes them to start picking
- **Fulfillment -> Billing**: Fulfillment emits `ShipmentDispatched` events; Billing consumes them to generate invoices
- **Ordering -> Billing**: Shared types for `CustomerId` and `Money`
```

Skill 会推断应使用哪种结构：

- 如果存在 `GLOSSARY-MAP.md`，读取它来找到 contexts
- 如果只有 root `GLOSSARY.md`，按 single context 处理
- 如果两者都没有，当第一个 term 被解决时懒创建 root `GLOSSARY.md`

存在多个 contexts 时，推断当前主题属于哪一个。如果不清楚，就询问。
