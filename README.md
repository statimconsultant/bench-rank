# BENCH RANK(ベンチプレス ランクシステム)

ベンチプレスのMAX重量をランク化するPWAです。ログインとバックエンドはなく、記録は各利用者の端末(LocalStorage)にだけ保存されます。
非公式のアプリで、Riot Games, Inc. とは関係ありません。

## 開発

Node.js 22.12 以上が必要です(確認は 26 で行いました)。

```powershell
npm install
```

```powershell
npm run dev
```

```powershell
npm test
```

```powershell
npm run build
```

```powershell
npm run preview
```

`npm run dev` ではオフライン機能は動きません。オフライン動作は `build` の後に `preview` で確認します。

## 公開手順

`npm run build` でできる `dist` フォルダの中身が、公開するファイルのすべてです。パスは相対指定なので、サブディレクトリでもそのまま動きます。
PWAとオフライン機能には **HTTPS** が必要です(下の2つの方法はどちらもHTTPSです)。

### 方法A: GitHub Pages(更新を続けるならこちら)

1. GitHubで空のリポジトリを作る(無料プランでPagesを使う場合は公開リポジトリ)
2. このフォルダをpushする(`<ユーザー名>` と `<リポジトリ名>` は置き換える)

   ```powershell
   git init -b main
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/<ユーザー名>/<リポジトリ名>.git
   git push -u origin main
   ```

3. リポジトリの **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選ぶ
4. **Actions** タブで「Deploy to GitHub Pages」が成功するのを待つ(手順3より先に実行されて失敗した場合は、Re-run する)
5. `https://<ユーザー名>.github.io/<リポジトリ名>/` を開いて確認し、このURLを友達に共有する

以後は `main` にpushするたびに、テストを実行してから公開されます。

### 方法B: Netlify Drop(Gitを使わない場合)

1. `npm run build` を実行する
2. https://app.netlify.com/drop に `dist` フォルダをドラッグ&ドロップする
3. 表示されたURLを共有する(サイトを残すには無料アカウントが必要です)

更新するときは、同じサイトの「Deploys」画面に新しい `dist` をドロップします。

### 公開後の注意

- **URLを変えないでください。** 記録はURLのドメインごとに保存されます。ドメインを変えると以前の記録は見えなくなるため、事前のエクスポートが必要です。
- 更新版は、利用者がオンラインでアプリを開いたときに自動で取り込まれ、画面が一度読み込み直されます。

## 公開後に実機で確認すること

- [ ] iPhone(Safari):「ホーム画面に追加」して起動できる。アイコン、画面の上下の余白が正しい
- [ ] Android(Chrome):インストールして起動できる
- [ ] 機内モードで起動できる
- [ ] エクスポートしたファイルを保存でき、ブラウザ版からホーム画面版へインポートで移せる
- [ ] 効果音をオンにすると鳴る(iPhoneはマナーモードだと鳴らない場合があります)
- [ ] 「視差効果を減らす」をオンにすると、演出の動きが控えめになる

## 構成

| 場所 | 内容 |
|---|---|
| `src/domain/ranks.ts` | **ランク名・基準重量・色の唯一の定義** |
| `src/domain/` | ランク判定、換算、入力検証、記録の集計、保存形式(画面に依存しない。テストあり) |
| `src/components/RankEmblem.tsx` | オリジナルのSVGランクアイコン |
| `src/components/CelebrationOverlay.tsx` | ランクアップ演出 |
| `src/screens/` | 各画面 |
| `scripts/make-icons.mjs` | ホーム画面用アイコンの生成(`npm run icons`) |

## 仕様の解釈

- 保存するのは記録(日付・重量kg・登録順)と設定だけです。現在のMAX、過去最高、累計ランクアップ回数、星は毎回履歴から計算します。
- 同じ日の記録の順序は登録順です。記録を修正しても登録順は変わりません。
- 演出の「初到達」は、追加する直前の履歴にある最高ランクを超えたかで判定します。
- 実測の重量は小数第2位で**切り捨て**て表示します(59.999kgが「60」と表示されないように)。lbの基準重量は小数第1位に**切り上げ**、「あと◯」も切り上げます。そのためlb表示では、基準ちょうどのkg記録が基準の表示より少し小さく見えることがあります(例: 117.5kg → 記録は259.04lb、基準は259.1lb)。判定はkgで行うので正しいランクになります。
- 「極端に大きい値」は250kg超です(`src/domain/input.ts`)。
- インポートは1件でも不正な記録があると全体を拒否します。未来の日付を含むファイルも拒否します。
