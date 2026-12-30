# 潮光航线 · Tidal Relay

一题一目录。先读 01_requirement。02 为待完成的起始工程，03 是可运行参考成品，04 提供两种验收材料，05 为实际开发摘要。所有贴图与几何由代码生成，离线运行时无需 CDN。

## 安装和运行

使用 Node.js 20.20.2、npm 及支持 WebGL2 的浏览器。以下命令在本目录逐行运行。首次安装依赖和 Chromium 需要联网。已有适配 Chromium 时可用环境变量 PLAY_BROWSER 指向其可执行文件。端口只监听回环地址。

```sh
cd 02_starter_project
npm ci
npm run build
cd ../03_reference_solution
npm ci
npm run build
npx playwright install chromium
npm run preview
```

打开终端显示的网址。地址后可加 `?seed=1024`。退出预览后回到包根目录执行以下命令。

```sh
node 04_verification/automated_test/physics.mjs
node 04_verification/automated_test/run_tests.mjs
```

物理测试使用参考项目的构建依赖。浏览器测试自动选择本机端口，自动打开与关闭两个独立预览。它要求起始工程能启动且在发射判据失败，成品须通过全部检查。若起始工程无法启动，测试同样报错。JSON 及截图默认写到 test-results，可用 QA_OUT 指定其他目录。

底层算法可复查、无登记账户和网络服务。音效为实时合成的短反馈。原始要求、验收标准、来源及使用范围见各自文档。

## 已归档的验收样本

从仓库根目录执行以下命令完成两份工程的锁定安装与构建，在首次运行时安装 Chromium，再复验。已有本地浏览器时可设置 PLAY_BROWSER 并跳过浏览器安装。

~~~sh
npm --prefix 02_starter_project ci && npm --prefix 02_starter_project run build && npm --prefix 03_reference_solution ci && npm --prefix 03_reference_solution run build
npm --prefix 03_reference_solution exec -- playwright install chromium
node 04_verification/automated_test/physics.mjs
node 04_verification/automated_test/run_tests.mjs
~~~

[起始工程记录](06_evidence/02_starter_project.json) 应在发射后保持原状态，触发预期失败。对照 [成品行为](06_evidence/03_reference_solution.json)、[浏览器输出](06_evidence/browser.log)、[物理测试](06_evidence/physics.log) 和 [需求矩阵](04_verification/requirement_to_test_matrix.csv)。计分和操作要求见 [试玩手册](04_verification/agent_playtest/playtest_plan.md)、[量表](04_verification/agent_playtest/rubric.json) 和 [观察记录](04_verification/agent_playtest/feedback.md)。

![待发射](06_evidence/03_reference_solution-start.png)
![操作中](06_evidence/03_reference_solution-interaction.png)
![第一关结算](06_evidence/03_reference_solution-harbor.png)
![通关](06_evidence/03_reference_solution-won.png)

复验采用 Node.js 20.20.2、锁定依赖、本地 Chromium 和 WebGL2 软件渲染。依赖从本机缓存离线安装。构建体积提示保留在日志中。06_evidence 为归档，重跑默认写入 test-results。文件完整性见 SHA256SUMS.txt，来源和许可见 PROVENANCE_AND_LICENSE.md。
