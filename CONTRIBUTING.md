# Contributing to Swim Log Check

## Reproduce a problem

Try the smallest input that shows the problem. Replace IDs, dates, measurements and ratings with invented values. Do not send a screenshot showing a real log, the file path of an athlete record or a personal email address. A line number from the included fixture is often enough.

## Make a change

1. Run `node --test test.js` from the repository root with Node.js 18+.
2. Put counting or validation rules in `swim.js`. Add a regression test that fails before the change. Test both zero and blank ratings whenever denominators change.
3. Edit `index.html` and `app.js` together for interface changes. Keep Chinese and English text consistent. Preserve offline behavior.
4. Rebuild with `node build.js > dist/swim-log-check.html`. The output includes the MIT license. Keep the generated file in sync with the source.
5. Run the tests again. Describe the observed behavior and the correction in the pull request. Update examples only when the intended behavior changes.

## Check a release

- Move a copy of the standalone HTML to an empty folder, open it offline and switch languages.
- Load `examples/log.csv`. Verify 9 input rows, 6 kept sessions and 4 review rows. Compare both exports to the expected files after normalizing the BOM and line endings.
- Clear the session. Confirm that the old results and download controls disappear.
- Check the release tree for private data, update the change log, and publish a version tag against the tested commit. Record the standalone file's SHA-256.

## 中文说明

提交反馈时，优先说明内置样例的行号、操作、预期和实际结果。需要新增示例时，请完全虚构所有字段。不要附真实训练数据、个人联系方式或能识别运动员的截图。

修改统计规则时，请补充覆盖空白与零值的测试。界面修改需同步中英文，并重新生成离线文件。发布前验证双语、两份导出和清空操作。
