// 팀 초대 메일 보내기 (Supabase Edge Function: send-invite-email)
//
// 앱이 초대(studio_invites)를 저장한 뒤 { inviteId }로 불러요.
// 부른 사람의 로그인 권한(RLS)으로 초대를 읽어서, 그 팀의 팀장만 메일을 보낼 수 있어요.
// Gmail 앱 비밀번호로 465번 포트(SSL)를 써요. Edge Function은 25·587번 포트를 막아 둬요.
// 비밀값: GMAIL_USER, GMAIL_APP_PASSWORD (Supabase 대시보드 → Edge Functions → Secrets)
// 배포: Supabase MCP deploy_edge_function (verify_jwt 켬)
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import nodemailer from 'npm:nodemailer@10.6.5'

/** 메일 링크는 늘 배포 주소로 보내요. 로컬(localhost)에서 초대해도 메일은 폰 같은 다른 기기에서 여니까요. */
const APP_URL = 'https://sellery-kohl.vercel.app'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c])

/**
 * 메일 내용. 글자(text)와 HTML 두 가지로 보내요.
 * [초대 수락하기]는 앱의 /invites/:inviteId?team=팀 ID로 가요. 로그인돼 있으면 바로 수락돼요.
 */
function inviteMail(link: string, inviter: string, team: string, email: string) {
  const subject = `[sellery] ${inviter}님이 '${team}' 팀에 초대했어요`
  const text = [
    `${inviter}님이 sellery에서 '${team}' 팀에 초대했어요.`,
    '팀원이 되면 같이 나가는 페어를 보고, 각자 책·굿즈를 넣어 판매를 기록할 수 있어요.',
    '',
    `초대 수락하기: ${link}`,
    `위 주소를 열고, 이 메일을 받은 주소(${email})를 쓰는 카카오·구글 계정으로 로그인하면 바로 팀원이 돼요.`,
    'sellery에 로그인해서 받은 초대에서 [참가하기]를 눌러도 돼요.',
    '',
    '모르는 초대라면 이 메일은 지워도 돼요.',
  ].join('\n')

  const t = escapeHtml(team)
  const i = escapeHtml(inviter)
  const e = escapeHtml(email)
  const html = `<!doctype html>
<html lang="ko">
<body style="margin:0;padding:24px 12px;background:#e8efda;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#233021;">
  <div style="max-width:480px;margin:0 auto;background:#fafbf6;border:1px solid #cfd8c2;border-radius:12px;padding:24px;">
    <p style="margin:0 0 4px;font-size:13px;color:#5e6b57;">sellery 팀 초대</p>
    <h1 style="margin:0 0 16px;font-size:20px;line-height:1.4;">${i}님이 '${t}' 팀에 초대했어요</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">팀원이 되면 같이 나가는 페어를 보고, 각자 책·굿즈를 넣어 판매를 기록할 수 있어요.</p>
    <a href="${link}" style="display:block;text-align:center;background:#354d33;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px;border-radius:8px;">초대 수락하기</a>
    <p style="margin:20px 0 0;font-size:14px;line-height:1.7;color:#5e6b57;">버튼을 누르고, 이 메일을 받은 주소(<strong style="color:#233021;">${e}</strong>)를 쓰는 카카오·구글 계정으로 로그인하면 바로 팀원이 돼요. sellery에 로그인해서 받은 초대에서 [참가하기]를 눌러도 돼요.</p>
    <p style="margin:20px 0 0;font-size:12px;color:#5e6b57;">모르는 초대라면 이 메일은 지워도 돼요.</p>
  </div>
</body>
</html>`
  return { subject, text, html }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return reply(405, { error: 'POST로 불러 주세요.' })

  const gmailUser = Deno.env.get('GMAIL_USER')
  const gmailPass = Deno.env.get('GMAIL_APP_PASSWORD')
  if (!gmailUser || !gmailPass) return reply(500, { error: '메일 설정(GMAIL_USER, GMAIL_APP_PASSWORD)이 없어요.' })

  const body = await req.json().catch(() => null)
  const inviteId = body?.inviteId
  if (!Number.isInteger(inviteId)) return reply(400, { error: '초대 번호가 없어요.' })

  // 부른 사람 권한으로 읽어요. 초대는 팀장과 받은 사람 본인에게만 보여요.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false },
  })
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return reply(401, { error: '로그인이 필요해요.' })

  const { data: invite, error } = await supabase
    .from('studio_invites')
    .select('studio_id, email, studios(name), users(nickname)')
    .eq('studio_invite_id', inviteId)
    .maybeSingle()
  if (error) return reply(500, { error: '초대를 읽지 못했어요.' })
  if (!invite || !invite.studios || !invite.users) return reply(404, { error: '초대를 찾을 수 없어요.' })
  // 받은 사람 본인도 초대가 보이지만, 메일은 팀장만 보내요.
  if (invite.email === user.email?.toLowerCase()) return reply(403, { error: '팀장만 초대 메일을 보낼 수 있어요.' })

  const link = `${APP_URL}/invites/${inviteId}?team=${invite.studio_id}`
  const mail = inviteMail(link, invite.users.nickname, invite.studios.name, invite.email)
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: gmailUser, pass: gmailPass },
  })
  try {
    await transporter.sendMail({ from: { name: 'sellery', address: gmailUser }, to: invite.email, ...mail })
  } catch (err) {
    console.error('send-invite-email: 보내기 실패', err instanceof Error ? err.message : err)
    return reply(502, { error: '메일을 보내지 못했어요.' })
  }
  return reply(200, { sent: true })
})
