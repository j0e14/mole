import {pcb,props,solve,defaults} from './engine.ts'
import {critique} from './protocol.ts'
export const dictionary:Record<string,string>={
 'C1 radius':'主機の必要半径','Unload travel':'荷下ろし経路長','Transfer travel':'搬送経路長','Stock X':'仮置き X','Stock Z':'仮置き Z','Stock width':'ヤード幅','Stock depth':'ヤード奥行','Stock outside lot':'ヤードが敷地外','C1 radius exceeded':'主機半径17mを超過','C1 mast clearance':'主機マストから1.5m未満','C1 slew restriction':'主機の旋回制限外',
 'Main slew':'主機の旋回制限','Full circle':'全周','Planned sector':'計画旋回のみ','Moved mast outside site':'移動後の主機マストが敷地外','Predict a response metric':'変化する応答指標を予測対象に指定してください','Unchanged prediction metric':'予測指標が変化していません','Site boundary':'敷地境界','Strong wind stop':'強風中止','Secure equipment and prevent overturning':'養生・転倒防止','Overreach (restrict slew)':'越境（旋回制限要）','Unmelted solder':'はんだ未溶融',
  'Lighting':'時間帯','Day':'昼間','Night':'夜間','Rainfall':'降雨量','Budget estimate':'概算費用','Staff':'人員','people':'人','Emissions estimate':'推定排出量','Rejected':'却下','Running':'再生中','Complete':'完了','Paused':'一時停止中','Idle':'待機中','Low':'低','High':'高',
  'Warp ×5 · layer spacing schematic':'反り5倍・層間隔は模式表示','Settlement · depth ×100':'沈下の深さを100倍表示','3D site · 1:1':'工事現場・等倍',
  'Steel':'鋼材','Laminate':'積層板','Copper':'銅','Dry, uniform • static reference':'乾燥・均質・静的条件','Uniform laminate':'均質な積層板',
  'Weight':'重量','Unit mass':'単体質量','Queue':'待ち時間','Waste':'廃棄物','Heat':'発熱量','Momentum':'運動量','Kinetic energy':'運動エネルギー','Drop energy':'落下エネルギー','Impact speed':'衝突速度','Impact impulse':'衝突時の力積','Friction limit':'摩擦力の上限','Braking distance':'制動距離','Slide ratio':'滑り比','Wind force':'風荷重','Overturn':'転倒モーメント','Restoring':'復元モーメント','Tip utilization':'転倒利用率','Beam stress':'梁の応力','Strain':'ひずみ','Deflection':'たわみ','Lower load':'下層荷重','Fatigue proxy':'疲労指数','Spread at 1 m':'深さ1 mでの分散圧','Impact force':'平均衝撃力','Elastic shortening':'弾性収縮量','Load integral':'累積荷重','Source settlement':'荷重点の沈下','Peak power':'ピーク強度','Emissions':'累積排出量','Overlap exposure':'同時作業の累積曝露','Congestion':'混雑による遅延率','Panel area':'基板総面積','Mismatch':'ひずみ差','Copper spread':'銅厚ばらつき','Trace resistance':'配線抵抗',
  'Etch time':'エッチング時間','Copper fill':'銅面積率','Drill time':'穴あけ時間','Peak temperature':'最高温度','Bore diameter':'穴径',
  'Sensitive to assumptions':'仮定により判定が変動','Within assumptions':'仮定範囲で超過なし','Within assumed limits':'仮定範囲で超過なし','Priority review':'優先的に要確認',
  'Metric':'評価項目','Unit':'単位','Schedule':'工程編集','Priority':'優先順','Task':'工程','After':'先行工程','Start':'開始可能時刻','Actual':'実施時間帯','Wait':'待ち時間','Resource':'使用資源','Vib idx':'振動指数','Dust idx·min':'粉塵指数・分','Check':'確認項目',
  'Truck':'トラック','Hammer':'杭打ち機','Hoist':'揚重機','Crew':'作業班','Invalid predecessor or defect limit':'先行工程と欠陥閾値','Road exposure':'道路への影響','Hoist load':'揚重荷重','Bearing or slip':'支持力と滑り','Vibration limit':'振動閾値','Overturn or reach':'転倒と到達範囲','Dust limit':'粉塵閾値','Load utilization > 100%':'耐荷重使用率が100%を超過','Overturning moment':'転倒モーメント超過','Sliding':'滑り条件に該当','Panel':'基板',
  'Critic':'AI批判','Copy packet':'依頼データをコピー','Export packet':'依頼データを保存','Load sample':'サンプルを読み込む','Import JSON':'JSONを読み込む','Validate critique':'批判を検証','Validate & rerun':'検証して再実行','Export response':'応答を保存','New proposal':'新しい提案','Import critique':'批判を取り込む','Sensitivity & causes':'感度分析と因果経路','Accept':'採用','Conditional':'条件付き採用','Reject':'却下','sample':'サンプル','external':'外部入力','user':'利用者','Construction':'工事','Validated rerun':'検証後の再実行','Critique':'批判','Differences':'差分','Sensitivity':'感度分析','Materials':'材料','Ledger':'証拠台帳','Model':'計算モデル','Export ledger':'台帳を保存',
  'Packet copied':'依頼データをコピーしました','Clipboard unavailable • export packet instead':'コピーできません。依頼データを保存してください。','Memory only • export ledger before closing':'一時保存のみです。閉じる前に台帳を保存してください。','Invalid JSON':'JSONの形式が正しくありません。',
  'Unexpected or missing fields':'余分な項目または不足項目があります。','File too large':'入力が長すぎます。','Declare sample or external':'origin に sample または external を指定してください。','Text required':'各項目に説明文を入力してください。','Empty proposal':'変更内容がありません。','Unknown prediction or unit':'予測項目、値または単位が不正です。','Nominal time must remain within 0.5–2× reference':'所要時間は基準の0.5〜2倍にしてください。','Invalid order, dependency or minutes':'工程順、依存関係または時間を確認してください。',
  [critique.failure]:'材料のばらつきで閾値付近の判定が逆転する可能性があります。',[critique.worse]:'並行作業を減らすと工期が延びる場合があります。待ち時間と歩留まりを確認してください。',[critique.test]:'影響が大きい条件で再実行し、全対象を比較してください。',
  'pcs':'個','teams':'班','layers':'層','min':'分','h':'時間','idx':'指数','idx·min':'指数・分','idx²·min':'指数²・分','N·min':'N・分',
  'Zoom in':'拡大','Zoom out':'縮小','Pan mode':'平行移動','Reset camera':'視点を戻す','Expand':'表示サイズを切替','Reset inputs':'条件を初期化','Restart':'先頭に戻る','Play':'再生','Pause':'一時停止','Time cursor, uncertainty and drivers':'時点値・不確かさ・支配要因','Scenario':'シナリオ','Time':'時刻','Target':'対象','Speed':'再生速度'
}
function add(keys:string[],values:string){
 const labels=values.split('|')
 if(keys.length!==labels.length)throw Error('Translation count mismatch')
 keys.forEach((k,i)=>dictionary[k]=labels[i])
}
add(pcb,'材料選定|積層|穴あけ|デスミア|無電解銅めっき|電解銅めっき|回路形成・エッチング|ソルダーレジスト|表面処理|部品実装|リフロー|検査')
add(props,'密度|弾性率|許容応力度|摩擦係数|反発係数|振動伝達係数|脆弱性係数|熱膨張係数|減衰比')
const siteResult=solve(defaults()),boardResult=solve(defaults(true))
add(siteResult.paths,'杭打ちと同時作業 → 地盤伝達 → 振動速度|音源強度 → 距離減衰と遮音 → 騒音レベル|作業時間 → 風による輸送 → 累積曝露|重量と接地面積 → 接地圧 → 地盤圧縮|沈下の勾配 → 地点間の変位差|放出速度と風 → 飛行と反発 → 到達距離|接地圧 → 深さによる減衰 → 追加応力')
add(siteResult.tips,'杭打ち時間をずらす|仮囲いを高くする|防塵対策を行うか同時作業を減らす|接地面積を広げる|地盤の剛性を高める|吊り上げ高さを下げる|接地面積を広げる')
add(boardResult.paths,'エッチング時間 → 配線幅の減少|銅面積率 → 配線間の橋絡|穴位置ずれ → 樹脂の残留|下地の被覆率 → めっきのばらつき|表裏の銅量差 → 曲げ変形|熱膨張係数の差 → 界面応力|保持時間と実装荷重 → 接合状態|穴位置ずれ → ランド幅の減少')
add(boardResult.tips,'配線幅を広げる|銅面積率を下げる|穴径を大きくする|同時処理枚数を減らす|表裏の銅量をそろえる|昇温を緩やかにする|保持時間を調整する|穴あけの送り速度を下げる')
export function initialJapanese(){
 try{return typeof window!=='undefined'&&window.localStorage.getItem('strata.language')==='ja'}catch{return false}
}
export function notification(s:string){
 if(s.startsWith('SyntaxError'))return dictionary['Invalid JSON']
 let msg=s.replace(/^Error: /,'')
 return dictionary[msg]||msg.replace('Locked or unknown: ','変更禁止または未定義の項目：').replace('Range, precision or unit: ','値の範囲・刻み幅・単位を確認：')
}

Object.assign(dictionary,{'Excavation':'掘削','Footings':'基礎','Slab':'床版','Frame':'躯体','Roof':'屋根','Facade':'外装','Services':'設備','Fit-out':'内装','Landscaping':'外構','Handover':'引き渡し','Office':'事務所','Workshop':'工場','Residential':'住宅','Gross floor area':'延床面積','Roof level':'軒高','Project':'計画読込','Excavator':'掘削機','Inspector':'検査員','Review limits':'閾値確認','Mixer':'ミキサー車','Frontage':'間口','Building depth':'奥行','Storey height':'階高','Floors':'階数','Structure':'構造','Use':'用途'})
