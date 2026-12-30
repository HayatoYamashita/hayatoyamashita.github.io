# 山下 勇斗 個人Webサイト

## ローカルでの確認方法

リポジトリのルートで次を実行し、http://localhost:8000/en/ または http://localhost:8000/ja/ を開きます。

```sh
python3 -m http.server 8000
```

## 項目の追加方法

`data/` 内の該当する JSON の配列に1件追記すると、英語版・日本語版の両方に反映されます。

- 日付は `"YYYY-MM"`（年だけなら `"YYYY"`）。表示順は日付から自動で決まります。
- 日本語と英語は `{ "en": "...", "ja": "..." }`。両言語で同じなら文字列1つで構いません。
- `"link"` は任意です。
- `"showIn": ["ja"]` を付けた項目は日本語版にだけ表示されます。

### News（`data/news.json`）

```json
{
  "date": "2027-05",
  "text": {
    "en": "Our paper \"Example Title\" has been accepted to EXAMPLE 2027.",
    "ja": "論文「Example Title」が EXAMPLE 2027 に採択されました。"
  },
  "link": "https://example.com/"
}
```

### 論文（`data/publications.json` の `papers`）

```json
{
  "category": "international",
  "date": "2027",
  "authors": ["Hayato Yamashita", "Co Author"],
  "title": "Example Paper Title",
  "venue": "Example Conference (EXAMPLE 2027)",
  "link": "https://example.com/paper"
}
```

国内会議（`"category": "domestic"`）で原題が日本語の場合：

```json
{
  "category": "domestic",
  "date": "2027-03",
  "authors": { "en": ["Hayato Yamashita", "Co Author"], "ja": ["山下 勇斗", "共著 者"] },
  "title": { "en": "English Translation", "ja": "日本語の原題" },
  "venue": { "en": "Example Symposium 2027 (EXS 2027)", "ja": "例シンポジウム2027（EXS 2027）" }
}
```

分類を増やすときは `categories` に追加し、その `id` を `category` に指定します。

```json
{ "id": "journal", "label": { "en": "Journals", "ja": "論文誌" } }
```

### 講演（`data/talks.json`）

```json
{
  "date": "2027-06",
  "event": "EXAMPLE 2027",
  "type": { "en": "Invited Talk", "ja": "招待講演" },
  "title": "Example Talk Title"
}
```

### 受賞（`data/awards.json`）

```json
{
  "date": "2027-03",
  "name": { "en": "Example Best Paper Award", "ja": "例シンポジウム 最優秀論文賞" },
  "authors": { "en": ["Hayato Yamashita", "Co Author"], "ja": ["山下 勇斗", "共著 者"] },
  "paper": { "en": "English Translation", "ja": "日本語の原題" },
  "link": "https://example.com/award",
  "showIn": ["ja"]
}
```

### 経歴（`data/career.json`）

`"end": null` は「現在 / Present」と表示されます。

```json
{
  "start": "2028-04",
  "end": null,
  "text": { "en": "Doctoral Program, ...", "ja": "... 博士後期課程" }
}
```

## GitHub Pages での公開手順

1. GitHub で Public リポジトリ `hayatoyamashita.github.io` を作成します。
2. このフォルダで次を実行します。

   ```sh
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/HayatoYamashita/hayatoyamashita.github.io.git
   git push -u origin main
   ```

3. リポジトリの Settings → Pages で、Source を「Deploy from a branch」、Branch を `main` / `/ (root)` にして保存します。
4. 数分後に https://hayatoyamashita.github.io/ で公開されます。
