# FormEntry

**From spoken responses to structured questionnaire data**

[Try the bilingual demo](https://zhuhuitang.github.io/FormEntry/) · [Project background](https://zhuhuitang.github.io/projects/questionnaire-data-entry-tool/)

FormEntry helps researchers review how an interview response becomes a spreadsheet value. Select a phrase to find the corresponding field, inspect a calculation, or flag an ambiguous answer before exporting to Excel.

## Try it in a minute

1. Open **Sleep & symptoms**. Select “It takes me 60 minutes to fall asleep.” Change the value to 30 minutes and watch the sleep estimate change from 7 to 7.5 hours. The original transcript stays visible.
2. Check the word **“occasionally”**. Leave the frequency blank or simulate a follow-up. Export the example to see the recorded values and their sources.
3. Switch to **Night awakenings**. Compare the participant’s reported sleep duration with the estimate. A bathroom trip during an awakening counts only once.

The demo uses two fictional Mandarin transcripts and prepared English translations. It runs in your browser without a microphone, account or API key. The rules are specific to this example and have not been validated for clinical use.

## 中文演示

点击页面右上角的「中文」即可切换界面。选择原话可以定位对应字段，修改入睡需时可以查看联动结果。遇到「偶尔」等含义不够明确的回答，可以保留空值或模拟追问，最后导出带原文依据的 Excel。演示只使用两份虚构记录，刷新后恢复初始状态。

## Source

Open **index.html** locally to run the same demo offline. To rebuild it, run `python3 build.py` with Python 3.10 or later. No dependencies need to be installed.

- `demo.js` contains both fictional cases, their translations and the review interactions.
- `fields.json` defines the 13 fields used in the examples. `parser.js` extracts values from the Mandarin source and calculates the study estimate.
- `xlsx.js` generates the example workbook. Third-party notices for the bundled icons and compression library are in `NOTICE.txt`.

This repository contains the interactive demo of FormEntry v0.5.1. The full research workspace, study dictionary and optional local services are kept separate.
