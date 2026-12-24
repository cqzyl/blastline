# 宿主配合清单（Twilio Voice AI Hackathon）

> Abu 侧已完成：作品代码、17 项测试、8 份 SDLC 文档、模拟评委两轮审批（78/100 有条件 PASS）、英文提交文案、<3 分钟视频脚本、部署手册。
> 以下 5 项必须宿主本人完成（涉及账号实名、支付、拨测与提交）。

## 硬时间节点（北京时间）

| 事项 | 截止 | 备注 |
|---|---|---|
| 作品提交（Devpost） | **2027-01-26 09:00** | 官方一手赛页：Jan 25 17:00 PT / 20:00 ET |
| 获奖公布 | **2027-02-19 14:00 PT ＝ 北京 02-20 06:00** | Devpost Email；中选后 **10 个工作日内**须回复领奖，否则奖金可作废 |
| 评审期 | 官方规则页未给具体起止 | 号码与服务须持续在线至公布后 |

> 口径说明：第三方聚合页提到「$25 推广码、01-23 04:00 截止」，**未被官方赛页证实**，不作为排期依据；官方仅说明部分功能需促销额度，具体以 Twilio Resources / 账号实测为准。

## 需要你做的 5 件事

1. **注册 Twilio 账号**（`twilio.com`），完成邮箱/手机验证。
   - 官方赛页说明注册试用账户免费、部分功能需促销额度；Conversation Relay / Agent Connect 对试用号的可用性须实测，必要时申请促销额度或升级账户。
   - 购买一个支持语音的 Twilio 号码。
   - 把 Account SID、Auth Token 留给你自己保管，**不要发明文给我**；我只需要你在服务器上按 `docs/06-DEPLOYMENT.md` 填环境变量。
2. **提供公网 Node 托管**（Render / Fly.io / Railway / 自有 VPS，须支持 HTTPS + WebSocket `wss://`）。若需要我代写部署配置（如 `render.yaml`、Dockerfile），说一声即可，不含任何凭据。
3. **真机拨测**（号码上线后，我可远程指导你逐项核验）：
   - "Analyze ENGS-30" → 88/100 GO、2 direct dependents
   - "Check AUTH-209" → 54/100 CAUTION、cycle + departed owner
   - "Analyze BILL-88" → 14/100 BLOCK、10 dependents
   - 播报中打断并追问 "Who owns the risk?" → 不串音、不重复旧句
   - 按 `9` 正常挂断
4. **录 <3 分钟公开 YouTube 视频**：按 `docs/07-DELIVERY.md` 脚本，**前 10–15 秒必须是真实通话画面**。你只需真机拨测时录屏 + 给我原始录屏，我做剪辑、字幕、配音与合成（沿用 Codegeist 那套零积分本地流水线，可用你的照片）。
5. **Devpost 提交**：`https://twilio.devpost.com/` → Join Hackathon → 填 `docs/DEVPOST_DRAFT.md` 文案，替换三处占位符（电话号码、YouTube 链接、GitHub 链接）；你登录后我可以按上次模式代填表单，涉及验证码/法律声明由你本人完成。

## 我这边现在就位的状态

- 目录：`E:/products/mine/WorkBuddyPerson/twilio-voice-app/`
- 测试：`pnpm test` → **17/17 通过**
- 场景：ENGS-30=88 GO / PAY-412=72 CAUTION / AUTH-209=54 CAUTION / BILL-88=14 BLOCK（全部由引擎现算）
- 模拟评委：第 1 轮 66/100 FAIL（发现 3 个真实缺陷）→ 修复 → 第 2 轮 **78/100 有条件 PASS**；真机/视频/号码三项列为宿主侧放行条件，未满足前不提交
- 未真机验证的部分已在 `docs/08-JUDGE-REVIEW.md` 如实标注，没有伪称已通

## 同时保留 Codegeist 主线

Codegeist 2026 评审 2027-01-05 开始、2027-02-15 公布；早晚查信与结算清单照常，两条线并行，不互相替代。
