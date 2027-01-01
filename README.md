# 循线 · 普里什蒂纳公交复核 / RouteLens

[赛题收录](https://apexhunter.org/competitions/genai-for-good-cities) · [IEEE 城市用例](https://ieeeht.org/wp-content/uploads/2026/11/GAI4GC-Cities-Use-Case-Transit-Route-Planning-AI-Assistant-Pristina-Kosovo.pdf) · [参赛要求](https://ieeeht.org/get-involved/funding-opportunities/genai-for-good/)

这是根据 GenAI for Good 城市挑战赛制作的独立研究原型。赛题已关闭。所有样例均为虚构，不含真实居民记录或受限数据。无正式报名、平台评测或城市试点。

解压后打开 index.html，无需服务器。数据工作区支持下载示例和导入 JSON。先应用更改，再保存工作区。刷新会清空未保存内容。导出工作区含输入全文，分享前需检查。打印可另存 PDF。预览环境可能限制脚本，请在本机浏览器打开。

## 试用路径

选择 R3。查看实际班距 18 分钟和计划 10 分钟，再试“反馈频次”。将实际班距改为 10 分钟并应用，观察变化。用 R5 检查数据不足分支。试问 SQ R3 vonesa、SR R2 razmak、EN R1 feedback，点击回答附带的定位按钮。SQ、SR、EN 指定阿尔巴尼亚语、塞尔维亚语或英语。界面为中文，短句检索覆盖班距、路况、反馈、天数和清单，部分问题需要换种说法。

## 三项设计与复现

1. 班表与同时间段观测 S、路况 T、居民反馈 F 以线路编号关联。每个来源标记都能在右侧卡片中核对。请先去重反馈并统一高峰、方向及观测口径。
2. 班距相对偏差、平均交通延误、日均反馈共同评分。线路卡还会移除反馈信号再计算一次，供敏感性检查。
3. 观测少于四天时停止分级，单列数据缺口。不能用高分直接决定改线。

每条记录对应一个站区的线路汇总。routes 内 id 唯一，area 为站区，scheduled 和 actual 是班距分钟数，traffic 是平均路况延误分钟数，reports 是已去重条数，days 是期间天数。selected 必须存在。strategy 可取 0、1、2。最多 60 条，柱图展示前八条，清单可访问全部。

|实验|真阳性|误报|漏报|F1|
|---|---:|---:|---:|---:|
|反馈频次|112|88|86|0.563|
|班距偏差|143|91|55|0.662|
|联合模型|142|56|56|0.717|

所有方法向最近的整数分取整，以 50 分为提示线。前两项分别把日均条数乘 25、非负相对班距偏差乘 100，上限 100。联合模型用逻辑回归，输入为非负相对偏差的两倍、延误除以 8、日均条数除以 2，均截到 2。训练种子 671、1,200 条、320 次全批次更新，测试种子 561、600 条。模拟器以隐藏压力 ≥0.64 定义复核标签，按压力加噪声生成观测。按 F1 选择联合模型。实地应用需重新采样并使用独立专家标签。模型不预测客流，未接入市政平台，训练、测试来自同一机制，不能据此声称真实精度。

## 工程说明

- src/engine.js 负责数据验证、计算和模拟样本。src/view.js 包含可视化与问答。src/base.js、src/shell.js 和模板负责导入、导出与交互。
- example-input.json 和 example-output.json 是示例输入及命令行输出。benchmark.json 为可复现实验。src/check.js 给出断言。ui.cjs 做模拟 DOM 验证，运行时会重新生成样例输入。未在真实浏览器中核验下载、滚动或打印。
- 推荐 Node 22 以上。只重建或运行算法测试无需安装包。jsdom 26.1.0 只用于模拟界面。Python 3.12 可运行 GENIE 客户端及其离线合同测试。

```bash
node build.cjs
node run.cjs example-input.json
node run.cjs --check
npm install --ignore-scripts --no-audit --no-fund
npm test
python test_genie.py
```

## 生成式助手与证据校验

默认网页以字符片段相似度选择问题类型，按当前数据填充模板。低相似度会提示改写，仍可能误解问题。真实生成式草稿通过可选命令行接入 [GENIE.AI HTTP API](https://genie-ai-7e342b.opensource.unicc.org/docs/reference/api-contracts/)，仅做过模拟服务测试，没有部署该平台或验证实际账户、翻译和返回结构。

从网页导出证据 JSON，或使用示例输出。先运行以下预览，核实数据范围。预览不联网。

```bash
python genie.py example-output.json --language en
```

只有在取得授权后，才向可信的自有 GENIE 服务发送。将 HTTPS 站点根地址放到进程环境 GENIE_ORIGIN。通过本机机密管理工具设置短期 GENIE_TOKEN，避免将凭据写入项目。对预览命令显式加 --send 才会向 /api/queries 发送提示与 facts 数组。服务可能记录该请求。每一行草稿须带单个来源标签，且数字必须出现在相应证据中，否则拒收。通过此检查也可能存在误译、错配或虚构结论，须逐句对照。支持的语言取决于实际服务配置。

## 发布前

每个目录可独立作为仓库。需要发布静态版时只选择 index.html 作为站点内容，不要把个人工作区、环境文件、访问凭据和非公开材料上传。若要正式开源或参赛，需由权利人确定许可、数据权限、无障碍及当地语言验证方式。尚未代表用户指定开源许可或公开发布。
