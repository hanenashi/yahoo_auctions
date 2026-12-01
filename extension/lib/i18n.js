// UI copy only. Listing prose, protocol values and JSON are never translated.
const pairs = [
  ['ローカルAPIに接続できません。APIを起動して接続設定を確認してください。', 'Failed to fetch'],
  ['ヤフオクの新規出品フォームを開いてください。このページでは入力できません。', 'Open the new-listing form; this page is not supported'],
  ['出品済みのオークションは入力対象にできません。', 'Existing auction targets are blocked'],
  ['フォームが確認時から変更されました。もう一度確認してください。', 'Form changed since preview; preview again'],
  ['フォームが再描画されました。一部の変更を確認し、もう一度プレビューしてください。', 'Form rerendered; inspect partial changes and preview again'],
  ['値が保持されませんでした。一部の変更を確認し、もう一度プレビューしてください。', 'Form did not retain all values; inspect partial changes and preview again'],
  ['4項目をクリアし、結果を確認しました。写真やその他の設定は変更していません。保存・出品も実行していません。', 'Four Yahoo fields cleared and verified. Photos and other settings were not changed. Nothing saved or submitted.'],
  ['4項目を入力し、結果を確認しました。写真と残りの設定を確認してヤフオクで下書きを保存してください。出品は別途承認が必要です。', 'Four fields filled and verified. Upload photos, check all remaining settings, and save the draft manually. Publication requires separate owner approval.'],
  ['ChatGPTへの相談文', 'ChatGPT prompt'], ['ChatGPTへの修正依頼', 'ChatGPT repair prompt'],
  ['新しい出品内容をローカルに保存しました。本文・状態・価格を確認し、文章の確認欄にチェックしてヤフオクへの入力内容を確認してください。写真と残りの設定はヤフオクで追加します。', 'Listing saved locally. Review the descriptions, condition and price, check the review box, then preview Yahoo changes. Add photos and remaining settings on Yahoo.'],
  ['変更をローカルに保存しました。ヤフオクには送信していません。', 'Changes saved locally. Nothing was sent to Yahoo.'],
  ['ローカル記録に接続しました。', 'Connected to local records.'], ['保存済みの下書きを選択してください。', 'Select a local draft first'],
  ['編集欄を空にしました。未保存・未確認の状態です。保存内容の再読込で復元できます。履歴と写真ファイルは残っています。', 'Extension editor cleared, unsaved and unreviewed. Reload selected record restores the saved plan; history and photo files are kept.'],
  ['ローカル下書きを作成しました。所有者からの情報だけを入力してください。', 'Created a local draft. Enter only owner-supplied facts.'],
  ['下書きを選択し、編集内容を保存してください。', 'Select a local draft and save editor changes first'],
  ['保存内容が変更されました。再読込してから相談文の作成・取込を行ってください。', 'Saved record changed; reload before importing or preparing a brief'],
  ['保存内容から相談文を作成しました。ChatGPTに貼り付けるか添付してください。AIへの自動送信は行っていません。', 'Brief prepared from this saved revision. Paste or attach it in normal ChatGPT; no AI service was contacted.'],
  ['長い相談文は .md ファイルをダウンロードして渡してください。', 'Use the handoff .md download for this longer brief'],
  ['相談文をコピーしました。ChatGPTに貼り付け、最終JSONをこちらに取り込んでください。', 'Brief copied. Paste it into ChatGPT; copy its final JSON back here.'],
  ['コピーできません。相談文を手動でコピーするか .md ファイルをダウンロードしてください。', 'Clipboard write unavailable. Select and copy the generated brief manually, or download its .md file.'],
  ['JSONファイルが120 KiBを超えています。', 'JSON file exceeds 120 KiB'],
  ['JSONファイルが120 KiBを超えています。写真データを除き、文章を短くしてください。', 'JSON file exceeds 120 KiB. Keep photos outside JSON and shorten the text.'],
  ['JSONファイルを読み込みました。検証してから編集欄へ取り込んでください。', 'JSON file loaded. Validate and preview before loading it into the editor.'],
  ['記録が変更されました。再読込して再検証してください。', 'Record changed; reload and validate again'],
  ['JSONを検証しました。変更を確認してから編集欄に読み込み、改めて内容を確認してください。', 'JSON validated. Inspect each change, then load it into the editor for a fresh review.'],
  ['現在のJSONを先に検証してください。', 'Validate the current JSON first'], ['下書きが変更されました。再検証してください。', 'Saved draft changed; validate again'],
  ['編集欄に読み込みました。日英の説明・写真・設定を確認し、確認済みにして保存してからヤフオクへ入力してください。', 'Imported into the editor only. Review both descriptions, photos and settings; check the review box and save before filling Yahoo.'],
  ['フォームを確認できませんでした。', 'No form preview returned'], ['入力内容をもう一度確認してください。', 'Preview again'],
  ['タブが変わりました。入力内容をもう一度確認してください。', 'Active tab changed; preview again'], ['入力結果を確認できません。フォームを確認してください。', 'No verification returned; inspect the form'],
  ['クリア対象を確認できませんでした。', 'No clearing preview returned'],
  ['クリア対象を確認してください。「確認した4項目をクリア」を押すまでヤフオクは変更されません。', 'Review the values to be cleared. The Yahoo form is unchanged until you click Clear the four previewed Yahoo fields.'],
  ['クリア対象を先に確認してください。', 'Preview clearing first'], ['タブが変わりました。クリア対象をもう一度確認してください。', 'Active tab changed; preview clearing again'],
  ['クリア結果を確認できません。フォームを確認してください。', 'No clearing verification returned; inspect the form'],
  ['番号付きの各ファイルをクリックして保存し、ヤフオクへアップロード後に順序を確認してください。元の写真は変更していません。', 'Click each numbered file to download a copy. Upload on Yahoo, then visually verify the photo order. Originals are unchanged.'],
  ['相談文を .md で保存', 'Download handoff .md'], ['回答テンプレートを .json で保存', 'Download compact reply template .json'],
  ['回答が長すぎます。画像データを除き、120 KiB以内のJSONファイルにしてください。', 'The answer is too long. Remove image data and use a JSON file within 120 KiB.'],
  ['ファイルをUTF-8形式のJSONとして作り直してください。', 'Ask ChatGPT for a UTF-8 JSON file.'],
  ['回答を読み取れませんでした。ChatGPTのコードブロック全体をコピーしてください。', 'The answer could not be read. Copy the complete ChatGPT code block.'],
  ['開始価格を1円以上の整数、または未確認の null に直してください。', 'Use a whole opening price of at least 1 JPY, or null if unknown.'],
  ['商品の状態を指定の選択肢、または未確認の null に直してください。', 'Use one of the supported item conditions, or null if unknown.'],
  ['商品名は65文字以内にしてください。', 'Keep the title within 65 characters.'], ['商品説明は文字列として、各30000文字以内にしてください。', 'Each description must be text within 30,000 characters.'],
  ['回答の形式が合いません。下の「修正依頼をコピー」をChatGPTに貼り付けてください。', 'This answer has an unsupported format. Use Copy repair prompt below and paste it into ChatGPT.'],
  ['ヤフオク出品アシスタント', 'Yahoo Listing Assistant'],
  ['ChatGPTと相談して出品文を作り、確認してからヤフオクへ入力します。', 'Prepare a listing with ChatGPT, review it, then fill Yahoo.'],
  ['商品：未選択　写真：未選択（ヤフオクで追加）', 'No item selected · Add photos on Yahoo later'],
  ['1. ChatGPTに相談する', '1. Talk to ChatGPT'],
  ['相談文をコピーしてChatGPTに貼り付け、商品について相談し、写真を見せます。準備できたら', 'Copy the prompt into ChatGPT. Discuss the item and show your photos. When ready, say'],
  ['「JSONを返して」', '“Return JSON”'], ['と伝えてください。', '.'],
  ['相談文をコピーする', 'Copy ChatGPT prompt'], ['もう一度コピー', 'Copy again'],
  ['相談の設定・確認済み情報', 'Prompt options & confirmed facts'], ['相談する言語', 'ChatGPT conversation language'],
  ['確認済みの情報を固定する（任意）', 'Protect confirmed facts (optional)'],
  ['自分で確認したことだけ入力してください。空欄は未確認です。AIの変更案は別に表示し、明示的に選ぶまで固定値を使います。', 'Enter only facts you have confirmed. Leave unknowns blank. AI changes are shown separately and require your explicit choice.'],
  ['商品名・型番', 'Item name / model'], ['確認済みの状態', 'Confirmed condition'], ['未確認', 'Unknown'],
  ['確認済みの開始価格（円）', 'Confirmed opening price (JPY)'], ['付属品（1行に1項目。「なし」も入力可）', 'Accessories (one per line; “none” is valid)'],
  ['傷・不具合・制限事項（1行に1項目）', 'Defects & limitations (one per line)'],
  ['未使用', 'Unused'], ['未使用に近い', 'Nearly unused'], ['目立った傷や汚れなし', 'No noticeable damage or dirt'],
  ['やや傷や汚れあり', 'Some damage or dirt'], ['傷や汚れあり', 'Damage or dirt present'], ['全体的に状態が悪い', 'Poor overall condition'],
  ['2. ChatGPTの回答を取り込む', '2. Import the answer'], ['回答を貼り付けて確認します。写真は後でヤフオクに追加できます。', 'Paste the answer below. Add photos directly on Yahoo later.'],
  ['ChatGPTの回答', 'ChatGPT answer'], ['長い回答はファイルで取り込む', 'Import a long answer from a file'], ['JSONファイル', 'JSON file'],
  ['回答を確認する', 'Check answer'], ['この内容で新しく準備する', 'Use this listing'],
  ['確認済み情報との比較', 'Compare with confirmed facts'],
  ['価格・状態は固定値を優先します。本文の内容は自動判定できません。両言語で、型番・付属品・欠陥・制限事項が正しく残っているか確認してください。', 'Confirmed price and condition take priority. Check both descriptions yourself for the correct model, accessories, defects and limitations.'],
  ['日本語・英語の本文と採用する値が、確認済み情報と一致していることを確認しました。', 'I checked both descriptions and the chosen values against my confirmed facts.'],
  ['ChatGPTに形式の修正を頼む', 'Ask ChatGPT to fix the answer'],
  ['下の依頼文を同じChatGPTの会話に貼り付け、修正された回答をもう一度取り込んでください。内容を推測して自動修正することはありません。', 'Paste this repair prompt into the same ChatGPT conversation, then import its corrected answer. Missing information will not be guessed.'],
  ['修正依頼をコピー', 'Copy repair prompt'], ['修正依頼をファイルで保存', 'Save repair prompt as a file'], ['元の回答も保存してChatGPTに添付', 'Save the original answer to attach in ChatGPT'],
  ['3. 出品内容を確認する', '3. Review your listing'], ['出品内容', 'Listing details'], ['商品名（65文字以内）', 'Title (up to 65 characters)'],
  ['日本語の商品説明', 'Japanese description'], ['英訳を確認・編集する', 'Review / edit the English translation'], ['対応する英訳', 'English translation'],
  ['商品の状態', 'Item condition'], ['未確認・要確認', 'Unknown / needs review'], ['開始価格（円）', 'Opening price (JPY)'],
  ['その他の設定・写真パス・全体の確認（詳細）', 'Other settings & full-plan review'], ['変更を保存する', 'Save changes'], ['入力欄をクリア', 'Clear editor'],
  ['未保存の入力欄を空にします。保存済みの内容を再読込すると元に戻せます。写真ファイルや保存履歴は削除しません。', 'Empty the editor. Reload the saved record to undo. Photo files and saved history are kept.'],
  ['ヤフオクへの入力', 'Fill Yahoo'], ['残りの確認事項', 'Remaining checks'],
  ['写真、カテゴリ、送料、終了日時はヤフオクで追加・設定してください。', 'Add photos and set category, shipping and closing time on Yahoo.'],
  ['商品名・日英の説明・状態・価格を確認しました。写真と残りの設定はヤフオクで追加・確認します。', 'I checked the title, both descriptions, condition and price. I will add photos and review the remaining settings on Yahoo.'],
  ['ヤフオクへの入力内容を確認', 'Preview changes on Yahoo'], ['確認した4項目を入力する', 'Fill the four reviewed fields'],
  ['写真のダウンロード・フォームのクリア', 'Photo downloads & form reset'], ['ローカル写真を番号付きで保存（詳細）', 'Download numbered local photos'],
  ['変更内容を確認してから、開いている新規出品フォームの商品名・HTML説明・状態・価格だけを空にします。写真や他の設定は変更せず、保存・出品も実行しません。', 'Preview first, then clear the title, HTML description, condition and price on the open new-listing form. Photos and other settings are kept. Nothing is saved or published.'],
  ['クリアする4項目を確認', 'Preview clearing four fields'], ['確認した4項目をクリア', 'Clear the four previewed fields'],
  ['自動で出品されることはありません。', 'Nothing is published automatically.'], ['別の商品を準備する', 'Start another item'],
  ['保存済みの出品・詳細ツール', 'Saved listings & advanced tools'], ['参考記録と履歴（編集不可）', 'Reference & history (read-only)'],
  ['API接続', 'API connection'], ['接続トークン', 'Pairing token'], ['接続する', 'Connect'], ['保存済みの出品', 'Listing'], ['接続すると記録を読み込みます', 'Connect to load records'],
  ['保存内容を再読込', 'Reload selected record'], ['ローカル記録を作成', 'Create a listing'], ['新しいID', 'New ID'], ['ローカル記録を作成する', 'Create local record'],
  ['記録に紐づくChatGPT入出力（詳細）', 'ChatGPT brief & JSON import'], ['コピー・相談・取込・確認', 'Copy, discuss, import, review'],
  ['先に情報と写真パスを保存してください。相談文をChatGPTに渡して相談し、回答を貼り付けるかファイルで取り込みます。確認するまで未確認の内容として扱います。', 'Save your facts and photo paths first. Generate a brief for normal ChatGPT, discuss the item, then paste its JSON reply or choose a file. Imported content is unverified until you review it.'],
  ['ChatGPTへの相談文を準備', 'Prepare ChatGPT brief'], ['生成された相談文', 'Generated brief'], ['相談文をコピー', 'Copy brief'], ['ChatGPTのJSON回答', 'ChatGPT JSON reply'],
  ['またはUTF-8のJSONファイル', 'Or choose a UTF-8 JSON file'], ['JSON全体または1つのJSONコードブロックを貼り付けてください', 'Paste the whole JSON object or its single JSON code block'],
  ['コピーの目安は16 KiBです。アプリ・キーボードによってはさらに短い制限があります。長い回答はファイルで渡せます。取込上限は120 KiB。写真はIDで指定し、ローカルに保持します。', 'Suggested clipboard budget: 16 KiB; keyboard/app limits may be lower. Longer replies can use a file. Import limit: 120 KiB. Photos stay local and are referenced by IDs.'],
  ['JSONを検証・確認', 'Validate & preview JSON'], ['確認した内容を編集欄に読み込む', 'Load preview into editor'],
  ['読込だけでは保存・承認・フォーム入力は行いません。編集欄を確認し、確認済みとして保存してからヤフオクへの入力に進んでください。', 'Loading does not save, approve or fill anything. Review the editor, mark it reviewed and save a local revision before using the Yahoo fill controls.'],
  ['送料負担', 'Shipping payer'], ['不明', 'Unknown'], ['出品者', 'Seller'], ['落札者', 'Buyer'], ['配送方法', 'Shipping method'], ['発送元の都道府県', 'Origin prefecture'], ['発送までの日数', 'Dispatch days'],
  ['終了日（日本時間）', 'Closing date (JST)'], ['終了時刻（日本時間）', 'Closing time (JST)'],
  ['ヤフオクの下書きを再度開くと終了日時が消えることがあります。出品前にヤフオクで設定し直してください。', 'Yahoo does not retain closing date and time when reopening a saved draft. Set them again on Yahoo before publication.'],
  ['写真パス（順番に1行1枚、最大10枚）', 'Ordered photo paths (one per line, up to 10)'], ['未確認事項・確認作業（1行に1項目）', 'Unresolved claims / review tasks (one per line)'],
  ['欠陥、所有者からの申告、日英の説明、付属品、全写真、価格、配送・終了設定を確認してください。', 'Check defects, owner-reported claims, both translations, accessories, all photos, price, shipping and closing settings.'],
  ['フォーム入力のために、この出品計画全体を確認しました。', 'I reviewed this complete local plan for form filling.'], ['ローカルAPIを npm start で起動してください。', 'Start the local API with npm start.'],
  ['保存済みの内容を読み込みました。', 'Saved listing loaded.'], ['相談文をファイルで保存', 'Save prompt as a file'],
  ['相談文をコピーしました。ChatGPTに貼り付けてください。', 'Prompt copied. Paste it into ChatGPT.'],
  ['相談文をChatGPTに貼り付け、商品と写真について相談してください。準備できたら「JSONを返して」と伝えます。', 'Paste the prompt into ChatGPT, discuss the item and photos, then ask it to return JSON.'],
  ['表示された相談文を手動でコピーするか、ファイルで保存してください。', 'Copy the displayed prompt manually, or save it as a file.'],
  ['長い相談文はファイルで保存してChatGPTに添付してください。', 'Save this long prompt as a file and attach it in ChatGPT.'],
  ['修正依頼をコピーしました。同じChatGPTの会話に貼り付けてください。', 'Repair prompt copied. Paste it into the same ChatGPT conversation.'],
  ['修正依頼をファイルで保存してください。', 'Save the repair prompt as a file.'], ['修正依頼を手動でコピーするか、ファイルで保存してください。', 'Copy the repair prompt manually, or save it as a file.'],
  ['新しい商品の準備を始めます。保存済みの出品は残っています。', 'Ready for another item. Saved listings are kept.'],
  ['回答ファイルを読み込みました。「回答を確認する」を押してください。', 'Answer file loaded. Click Check answer.'],
  ['確認済み情報とAIの提案を比較し、両言語の本文を確認してください。変更案はチェックするまで採用しません。', 'Compare the AI proposals with your facts and check both descriptions. Changes apply only when selected.'],
  ['回答を確認できました。新しく準備してから、本文・状態・価格を確認してください。', 'Answer checked. Use this listing, then review the descriptions, condition and price.'],
  ['回答をもう一度確認してください。', 'Check the answer again.'], ['本文に確認済み情報が残っていることを確認してください。', 'Confirm that both descriptions preserve your facts.'],
  ['変更を保存してから入力内容を確認してください。', 'Save your changes before previewing.'], ['入力前に内容を確認してください。', 'Review the content before filling.'],
  ['上の「ChatGPTと出品文を作る」から新しい出品を準備できます。', 'Use the ChatGPT steps above to prepare a new listing.'],
  ['文章の確認を記録しました。ヤフオクへの入力内容を確認してください。写真と残りの設定・質問は別途確認が必要です。', 'Text review recorded. Preview the changes on Yahoo. Photos and remaining settings still need review.'],
  ['文章の確認を解除しました。入力前にもう一度確認してください。', 'Text review cleared. Review again before filling.'],
  ['4項目を入力・保存し、文章の確認欄にチェックしてください。', 'Complete and save the four fields, then check the text-review box.'],
  ['保存内容が変更されています。再読込して確認してください。', 'The saved listing changed. Reload and review again.'],
  ['変更前と変更後の内容を確認してください。この段階ではヤフオクの内容は変わりません。', 'Review the before and after values. Yahoo has not been changed yet.'],
  ['4項目を入力し、値を確認しました。写真を追加し、残りの設定と質問を確認してください。保存・出品は実行していません。', 'Four fields filled and verified. Add photos and check remaining settings. Nothing was saved or published.'],
];
const translations = new Map(pairs.flatMap(([ja, en]) => [[ja, { ja, en }], [en, { ja, en }]]));
export function translate(text, language) {
  const exact = translations.get(text)?.[language];
  if (exact) return exact;
  if (language === 'ja') {
    if (/^Missing or ambiguous field:/.test(text)) return '入力欄を特定できません。新規出品フォームと各設定を確認してください。';
    if (/^Field unavailable:/.test(text)) return '入力欄が使えません。商品説明はHTMLタグ入力を選択してください。';
    if (/^Condition option not recognized:/.test(text)) return 'ヤフオクの状態選択肢を確認してください。';
  }
  return text;
}

export function createUiLanguage(root, initial = 'ja') {
  let language = initial;
  const originals = new WeakMap();
  // An option's displayed label must never change its submitted value.
  root.querySelectorAll('option').forEach(option => option.setAttribute('value', option.value));
  const attributes = [...root.querySelectorAll('[placeholder], [aria-label]')].flatMap(node => ['placeholder', 'aria-label'].filter(name => node.hasAttribute(name)).map(name => ({ node, name, text: node.getAttribute(name) })));
  function refresh() {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement.closest('textarea, pre, script, #listing, #listingSummary, #blockers, #factChanges, #recordInfo, #uiLanguage, #conversationLanguage')) continue;
      const current = node.textContent;
      const previous = originals.get(node);
      const original = previous?.rendered === current ? previous.original : current;
      const clean = original.trim();
      const rendered = clean ? original.replace(clean, () => translate(clean, language)) : original;
      originals.set(node, { original, rendered });
      if (current !== rendered) node.textContent = rendered;
    }
    for (const {node, name, text} of attributes) node.setAttribute(name, translate(text, language));
    document.documentElement.lang = language;
    document.title = translate('ヤフオク出品アシスタント', language);
  }
  const observer = new MutationObserver(refresh);
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  return { set(value) { language = value === 'en' ? 'en' : 'ja'; refresh(); }, refresh, get language() { return language; } };
}
