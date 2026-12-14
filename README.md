# Swim Log Check · 泳记

An offline CSV checker for swim training logs. Review malformed records and duplicate sessions, then export weekly totals per swimmer. A missing pain rating contributes to training volume but stays out of the rating denominator.

**Start** → Download the ZIP from GitHub's Code menu, extract it, keep `swim.js` beside `index.html`, and open `index.html` in a modern browser. No server, package install or account is needed. The interface is in Simplified Chinese. Choose **查看虚构示例** to try synthetic records, **下载示例 CSV** for a template, **选择 CSV 文件** to load a file, and **导出周汇总 CSV** to save the result.

**快速使用** → 从 GitHub 的 Code 菜单下载 ZIP，解压后双击 `index.html`。请把 `swim.js` 留在同一目录。先试用虚构示例，再用自己的匿名编号替换示例行。应用在浏览器本地读取文件，不上传记录，也不使用浏览器本地存储。请妥善保管导出的文件。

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

1. Empty lines are ignored. Rows with invalid fields are excluded first. The app shows the original line numbers for the first 100 rejected rows.
2. If two or more remaining rows share the same athlete, date and session number, the entire group is excluded. Correct the input and reload it to resolve duplicates.
3. Weeks begin on Monday. The export contains one row per swimmer per observed week. Weeks without accepted sessions are omitted.
4. `answered` counts valid ratings, including zero. `positive` counts ratings above zero. `missing` counts blank ratings. All accepted sessions contribute to distance and duration. If no rating was given, the interface shows a dash.
5. Counts refer to sessions, not distinct swimmers or injuries. These fields do not implement a clinical questionnaire or predict injury.

内置的六条虚构记录合计 8,300 米、245 分钟。5 次给出疼痛评分，其中 3 次大于 0，另 1 次漏填。先核对排除行，再使用结果。汇总单位是训练场次，不能把出现疼痛的场次占比解释为人群损伤率。

## Development / 维护

This is a new project. The initial code, tests and documentation were developed with AI assistance. The repository owner coordinates maintenance. No real athlete data or usage claims are included.

Run `node --test test.js` with Node.js 18 or newer. The browser app itself requires no Node.js runtime. To report a bug, include the browser version, expected result and a small **synthetic** CSV. Never attach actual training logs, names or medical information to a public issue. Changes to counting rules should include a regression test.

MIT license. See [LICENSE](LICENSE).
