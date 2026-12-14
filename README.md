# Swim Log Check · 泳记

**[Download the offline app · 下载离线版](https://github.com/wangjinjuhnu-ai/swim-log-check/raw/refs/heads/main/dist/swim-log-check.html)** · [Sample CSV](examples/log.csv) · [Report a problem / 反馈问题](https://github.com/wangjinjuhnu-ai/swim-log-check/issues/new/choose)

A coach logs two sessions on the same day. Another swimmer leaves a rating blank. How do you count the training without counting a duplicate or assuming a missing response means zero? Swim Log Check checks one CSV locally and exports a weekly summary and a separate list of rows to review.

**Open the downloaded HTML file** in a modern browser. Choose **Try a log with errors** to follow the example below. An English/Chinese toggle keeps the current results. No server, account or packages are required. If a browser opens the source text, save it as `swim-log-check.html` or download the repository ZIP, extract it and open the HTML file in `dist`.

**下载后双击打开**，点击「查看含错示例」。也可以从 Code 菜单下载 ZIP，解压后打开 `dist/swim-log-check.html`。中英文可随时切换。所有计算均在本地进行，不上传文件，也不将记录写入浏览器本地存储。周汇总包含运动员编号，请妥善保管。

## A 60-second check / 一分钟复核

Use [nine synthetic sessions](examples/log.csv). Line numbers start with the header as line 1.

| CSV line | What to expect | 如何处理 |
| --- | --- | --- |
| 2–3 | Two sessions on the same day, different session numbers | 当日两练，两行均保留 |
| 4 | 1,800 m with a blank rating | 计入训练量，评分分母不增加 |
| 8–9 | Same swimmer, date and session with conflicting distances | 两行都排除，回到原始记录确认 |
| 10 | An impossible date and a rating of 11 | 排除并指出两个错误字段 |

The six accepted sessions total **8,300 m and 245 minutes**. Three of five rated sessions report pain. One rating is missing. Compare your exports with [weekly.csv](examples/weekly.csv) and [review.csv](examples/review.csv). Only line endings and the spreadsheet-friendly UTF-8 byte order mark may differ.

**试一试**：把第 4 行留空的评分改成 0，重新导入。训练距离保持 8,300 米，已评场次从 5 增至 6，漏填数从 1 降至 0。该步骤只用于上面的虚构样例，实际数据应回查原始记录。

## Input / 输入

UTF-8 CSV, at most 2 MiB in the browser. One session per physical line. Use exactly these six column names in any order. Quoted fields and a UTF-8 BOM are accepted. Multiline fields are unsupported.

```csv
athlete_id,date,session,meters,minutes,pain
A01,2026-01-05,1,1500,40,0
A01,2026-01-05,2,800,25,2
B02,2026-01-07,1,1800,50,
```

| Field | Meaning and validation | 填写说明 |
| --- | --- | --- |
| athlete_id | 1–32 ASCII letters, digits, underscores or hyphens. Start with a letter or digit. Case sensitive. | 匿名编号，建议以字母开头，防止表格软件省略前导零 |
| date | Calendar date, YYYY-MM-DD | 训练日期 |
| session | 1–999, no leading zero | 当日场次编号，同一天多次训练分别编号 |
| meters | 0–9999999, integer | 距离，单位为米 |
| minutes | 1–1440, integer | 时长，单位为分钟 |
| pain | Blank or an integer from 0 to 10 | 自评疼痛，0 表示无疼痛，空白表示未填 |

## Counting rules / 统计规则

1. Empty lines are ignored. Rows with invalid fields are excluded first. The review lists all flagged lines in pages of 50. Both CSV exports include every page.
2. If two or more remaining rows share the same athlete, date and session number, the entire group is excluded. Correct the input and reload it to resolve duplicates.
3. Weeks begin on Monday. The export contains one row per swimmer per observed week. Weeks without accepted sessions are omitted.
4. `answered` counts valid ratings, including zero. `positive` counts ratings above zero. `missing` counts blank ratings. All accepted sessions contribute to distance and duration. If no rating was given, the interface shows a dash.
5. The unit of analysis is a training session. These fields do not implement a clinical questionnaire or predict injury.

内置的六条虚构记录合计 8,300 米、245 分钟。5 次给出疼痛评分，其中 3 次大于 0，另 1 次漏填。先核对排除行，再使用结果。汇总单位是训练场次，不能把出现疼痛的场次占比解释为人群损伤率。

## Reproducible analysis / 批量复核

The optional command line uses the same parser as the browser. Use Node.js 18 or newer, with no installation step. Replace the file path with `-` for standard input. Keep input and output paths separate.

```sh
node cli.js review examples/log.csv > review-out.csv
node cli.js weekly examples/log.csv > weekly-out.csv
```

Exit code **0** means no excluded rows. **1** means the output is available with exclusions, as in this example. **2** means input or command failure. Review outputs omit the original cell values. A duplicate group is identified by its first CSV line. The weekly table includes the swimmer ID. Reports use ASCII sort order within each week. When opening CSV in spreadsheet software, import the ID as text.

命令行和网页使用同一个核查程序。示例故意保留错误，两条命令均应返回 1 并产出结果。核查清单只含原行号、处理方式、问题类别、字段和重复组首行号。原始数据与导出文件请分开保存，编号按文本导入。

## Feedback and maintenance / 反馈与维护

[Open a report](https://github.com/wangjinjuhnu-ai/swim-log-check/issues/new/choose) with the app version, the smallest **synthetic** example possible and the result you expected. The [contribution guide](CONTRIBUTING.md) covers local tests, privacy and release checks. Please keep real athlete records out of public issues.

这是一个新项目。仓库所有者负责维护，初版程序、测试和说明有 AI 辅助。欢迎使用虚构样例反馈问题，请勿公开真实训练记录或任何个人信息。

The repository owner maintains this new project. The software, tests and documentation were developed with AI assistance. [Version history](CHANGELOG.md) · [MIT license](LICENSE).
