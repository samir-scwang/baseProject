import React, { Component } from 'react'
import axios from 'axios'
import {
  Upload, Button, Select, InputNumber, message, Typography, Divider, Space,
  Tooltip, Tag, Popover, Badge
} from 'antd'
import {
  InboxOutlined, UploadOutlined, ReloadOutlined, DownloadOutlined
} from '@ant-design/icons'

const { Dragger } = Upload
const { Title, Text } = Typography
const { Option } = Select

// ========= 后端地址 =========
const API_BASE = 'http://127.0.0.1:5000'
const API_PARSE = `${API_BASE}/stu/course/parse`

// ========= 常量 =========
const WEEKDAYS = ['星期一','星期二','星期三','星期四','星期五','星期六','星期日']
// 默认展示 1~12 节（可按需调整）
const PERIODS = Array.from({ length: 12 }, (_, i) => i + 1)
// 课节 -> 默认时间映射（如需与学校作息精确对齐可自行修改）
const PERIOD_TIME = {
  1: '08:00', 2: '08:45', 3: '10:00', 4: '10:45',
  5: '13:30', 6: '14:15', 7: '15:30', 8: '16:15',
  9: '18:30', 10: '19:15', 11: '20:10', 12: '20:55'
}
const TYPE_COLOR = { '讲课':'blue', '实验':'purple', '实践':'green' }
const LIGHT_BG = '#fafafa'

// ========= 小工具 =========
// 从 "1-2节" 抽取起止节次
function parseSections(sections) {
  if (!sections) return { start: null, end: null }
  const m = String(sections).match(/(\d+)(?:-(\d+))?节?/)
  if (!m) return { start: null, end: null }
  const start = parseInt(m[1], 10)
  const end = m[2] ? parseInt(m[2], 10) : start
  return { start, end }
}
// 解析 "1-16周"、"7-10周"、"2-12周、14周" 等，返回某一周是否命中
function weekHit(weeksStr, targetWeek) {
  if (!weeksStr) return true
  const s = weeksStr.replace(/\s/g,'').replace(/周/g,'')
  // 分隔符：, 、 ; 、
  const parts = s.split(/[,，、;]/).filter(Boolean)
  for (const p of parts) {
    const m = p.match(/^(\d+)(?:-(\d+))?$/)
    if (m) {
      const a = parseInt(m[1],10), b = m[2]?parseInt(m[2],10):a
      if (targetWeek >= a && targetWeek <= b) return true
      continue
    }
    const single = parseInt(p,10)
    if (!Number.isNaN(single) && single === targetWeek) return true
  }
  return false
}
// 文本稳定配色（同名课程固定颜色）
function colorFromName(name='') {
  let h = 0
  for (let i=0;i<name.length;i++) h = (h*31 + name.charCodeAt(i)) >>> 0
  const hue = h % 360
  return `hsl(${hue} 75% 88%)`
}
// 计算更深的边框/标题色
function borderFromBG(bg) {
  // 把 hsl(...) 亮度降低
  const m = bg.match(/hsl\((\d+)\s+(\d+)%\s+(\d+)%\)/)
  if (!m) return '#bbb'
  const h = m[1], s = m[2], l = Math.max(20, Math.min(90, parseInt(m[3],10)-18))
  return `hsl(${h} ${s}% ${l}%)`
}
// =============== 组件开始 ===============
export default class CourseManage extends Component {
  state = {
    fileList: [],
    uploading: false,
    loading: false,
    raw: [],         // 后端原始 items
    week: 1,         // 当前周
    events: [],      // 过滤并变换后的课程（含定位信息）
  }

  componentDidMount() {
    this.injectStyle()
  }

  // 注入页面样式（一次）
  injected = false
  injectStyle() {
    if (this.injected) return
    const css = `
    .tt-wrap { max-width: 1300px; margin: 0 auto; padding: 16px; }
    .tt-toolbar { display: grid; grid-template-columns: 1.2fr 1fr; gap: 16px; align-items: start; }
    .tt-panel { padding: 12px; border: 1px solid #f0f0f0; border-radius: 10px; background: #fff; }
    .tt-grid {
      display: grid;
      grid-template-columns: 90px repeat(7, 1fr);
      grid-template-rows: 42px repeat(${PERIODS.length}, minmax(54px, 1fr));
      gap: 6px;
      background: ${LIGHT_BG};
      padding: 8px;
      border: 1px solid #eee;
      border-radius: 14px;
      position: relative;
      overflow: hidden;
    }
    .tt-cell {
      background: #fff;
      border: 1px dashed #eee;
      border-radius: 10px;
      font-size: 12px;
      display: flex; align-items: center; justify-content: center;
      color: #888;
      user-select: none;
    }
    .tt-header { background: linear-gradient(180deg,#fff, #f9f9f9); border: 1px solid #eee; color:#333; font-weight: 600; }
    .tt-time { font-weight: 600; color:#555; }
    .tt-slot { position: relative; background: #fff; border: 1px solid #f2f2f2; border-radius: 10px; }
    .tt-block {
      position: relative;
      padding: 8px 10px;
      border-radius: 12px;
      box-shadow: 0 6px 14px rgba(0,0,0,0.06);
      border: 1px solid transparent;
      height: 100%;
      display: flex; flex-direction: column; gap: 6px;
      overflow: hidden;
    }
    .tt-block .title { font-weight: 700; font-size: 13px; line-height: 1.2; color: #222; }
    .tt-block .meta  { font-size: 12px; color: #444; display:flex; flex-wrap: wrap; gap:6px }
    .tt-dot { width:8px; height:8px; border-radius: 50%; display:inline-block; margin-right:6px; border:1px solid rgba(0,0,0,.1); }
    .tt-badge { font-size: 11px; border-radius: 20px; padding: 2px 8px; background:#fff; border:1px solid rgba(0,0,0,.06) }
    .tt-legend { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
    .tt-legend .item { display:flex; align-items:center; gap:6px; }
    .tt-empty { color:#bbb; font-size:13px; }
    @media (max-width: 1024px){
      .tt-grid { grid-template-columns: 70px repeat(7, 1fr); }
      .tt-toolbar { grid-template-columns: 1fr; }
    }
    `
    const el = document.createElement('style')
    el.innerHTML = css
    document.head.appendChild(el)
    this.injected = true
  }

  // 上传受控
  uploadProps = {
    name: 'file',
    accept: 'application/pdf',
    multiple: false,
    beforeUpload: (file) => {
      this.setState({ fileList: [file] })
      return false
    },
    onRemove: () => this.setState({ fileList: [] }),
    fileList: this.state?.fileList || [],
  }

  // 调后端解析
  handleParse = async () => {
    const { fileList, week } = this.state
    if (!fileList.length) return message.warning('请先选择 PDF 课表文件')
    const form = new FormData()
    form.append('file', fileList[0])

    this.setState({ uploading: true, loading: true })
    try {
      const res = await axios.post(API_PARSE, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      })
      if (!res.data?.ok) throw new Error(res.data?.msg || '解析失败')
      const raw = (res.data.items || []).map((it, idx) => ({ key: idx, ...it }))
      this.setState({ raw, uploading: false, loading: false }, () => this.rebuildEvents(week))
      message.success(`解析成功：${raw.length} 条`)
    } catch (e) {
      console.error(e)
      message.error(`解析失败：${e.message || e}`)
      this.setState({ uploading: false, loading: false })
    }
  }

  // 依据当前周重建事件（渲染块）
  rebuildEvents = (week) => {
    const { raw } = this.state
    const events = []
    raw.forEach(r => {
      const dayIdx = WEEKDAYS.indexOf(r.weekday)
      if (dayIdx < 0) return
      if (!weekHit(r.weeks, week)) return
      const { start, end } = parseSections(r.sections)
      if (!start || !end) return
      // 构造渲染块
      const bg = colorFromName(r.name || '')
      const br = borderFromBG(bg)
      events.push({
        day: dayIdx, start, end,
        name: r.name || '-',
        teacher: r.teacher || '',
        room: r.classroom || '',
        campus: r.campus || '',
        weeks: r.weeks || '',
        sections: r.sections || '',
        type: r.type_inferred || r.type_symbol || '',
        classId: r.class_id || '',
        classType: r.class_type || '',
        weekHours: r.week_hours || '',
        totalHours: r.total_hours || '',
        credit: r.credit || '',
        note: r.note || '',
        raw: r.raw,
        bg, br
      })
    })

    // 简单冲突处理：同一列（同一天）按开始节排序；出现重叠时以“偏移列”横向分栏
    const arranged = []
    for (let d=0; d<7; d++){
      const list = events.filter(e=>e.day===d).sort((a,b)=>a.start-b.start || b.end-a.end)
      const lanes = [] // 每个车道里最后一个事件的结束节次
      list.forEach(ev=>{
        let lane = 0
        while (lane < lanes.length && lanes[lane] >= ev.start) lane++
        lanes[lane] = ev.end
        ev.lane = lane
        ev.lanes = lanes.length
        arranged.push(ev)
      })
    }
    this.setState({ events: arranged })
  }

  // 导出 CSV
  exportCSV = () => {
    const { events, week } = this.state
    if (!events.length) return message.info('暂无数据可导出')
    const headers = ['周次','星期','节次','课程','类型','教师','校区','场地','教学班','周次范围','学时组成','周学时','总学时','学分','备注']
    const rows = events.map(e => ([
      week, WEEKDAYS[e.day], `${e.start}-${e.end}节`, e.name, e.type, e.teacher, e.campus, e.room,
      e.classId, e.weeks, e.classType, e.weekHours, e.totalHours, e.credit, e.note || (e.raw ? `RAW:${e.raw}` : '')
    ]))
    const csv = [headers, ...rows].map(line => line.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = 'courses_week.csv'; a.click(); URL.revokeObjectURL(url)
  }

  renderHeaderRow() {
    return (
      <>
        <div className="tt-cell tt-header" style={{ gridColumn: '1 / 2', gridRow: '1 / 2' }}>
          时段
        </div>
        {WEEKDAYS.map((d, i)=>(
          <div key={d} className="tt-cell tt-header" style={{ gridColumn: `${i+2} / ${i+3}`, gridRow: '1 / 2' }}>
            {d}
          </div>
        ))}
      </>
    )
  }

  renderTimeColumn() {
    return PERIODS.map(p => (
      <div key={p} className="tt-cell tt-time" style={{ gridColumn: '1 / 2', gridRow: `${p+1} / ${p+2}` }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
          <div>第{p}节</div>
          <div style={{ fontSize:11, color:'#999' }}>{PERIOD_TIME[p] || ''}</div>
        </div>
      </div>
    ))
  }

  renderEmptySlots() {
    // 画出“白格子”，让网格更像课表
    const cells = []
    for (let d=0; d<7; d++){
      for (let r=0; r<PERIODS.length; r++){
        cells.push(
          <div key={`slot-${d}-${r}`} className="tt-slot" style={{ gridColumn: `${d+2} / ${d+3}`, gridRow: `${r+2} / ${r+3}` }} />
        )
      }
    }
    return cells
  }

  renderBlocks() {
    const { events } = this.state
    if (!events.length) {
      return (
        <div className="tt-empty" style={{ gridColumn: '1 / span 8', gridRow: '2 / span 12', display:'flex', alignItems:'center', justifyContent:'center' }}>
          暂无课程，请上传 PDF 并选择周次
        </div>
      )
    }
    return events.map((e, idx) => {
      // 计算在网格中的定位
      const colStart = e.day + 2
      const colEnd = colStart + 1
      const rowStart = e.start + 1
      const rowEnd = e.end + 2
      // 冲突横向分栏（同一格内左右排列）
      const laneCount = Math.max(1, e.lanes || 1)
      const widthPct = (100 / laneCount)
      const leftPct = (e.lane || 0) * widthPct
      const blockStyle = {
        gridColumn: `${colStart} / ${colEnd}`,
        gridRow: `${rowStart} / ${rowEnd}`,
        padding: 6,
        // 让块在 cell 内侧再“分栏”
        display: 'flex'
      }
      const innerStyle = {
        width: `calc(${widthPct}% - 4px)`,
        marginLeft: `${leftPct}%`,
        background: e.bg,
        borderColor: e.br
      }
      const title = (
        <div>
          <div style={{ fontWeight: 700 }}>{e.name}</div>
          <div style={{ marginTop: 6, color:'#555' }}>
            {WEEKDAYS[e.day]} | {e.sections} | {e.weeks}
          </div>
          <div style={{ marginTop: 6, color:'#666' }}>
            教师：{e.teacher || '-'}　地点：{e.campus ? `${e.campus}·` : ''}{e.room || '-'}
          </div>
          <div style={{ marginTop: 6, color:'#777' }}>
            教学班：{e.classId || '-'}　学分：{e.credit || '-'}
          </div>
          {e.raw && <div style={{ marginTop: 6, color:'#999' }}>原文：{e.raw}</div>}
        </div>
      )
      return (
        <div key={idx} style={blockStyle}>
          <Popover content={title} title="课程详情" overlayStyle={{ maxWidth: 420 }}>
            <div className="tt-block" style={innerStyle}>
              <div className="title">
                <span className="tt-dot" style={{ background: e.br }} />
                {e.name}
              </div>
              <div className="meta">
                {e.type && <Tag color={TYPE_COLOR[e.type] || 'blue'} className="tt-badge">{e.type}</Tag>}
                {e.sections && <Tag className="tt-badge">{e.sections}</Tag>}
                {e.weeks && <Tag className="tt-badge">{e.weeks}</Tag>}
                {e.room && <Tag className="tt-badge">{e.room}</Tag>}
              </div>
              <div style={{ fontSize: 12, color:'#555' }}>
                {e.teacher || ''}
              </div>
            </div>
          </Popover>
        </div>
      )
    })
  }

  exportTips() {
    return (
      <div className="tt-legend">
        <div className="item"><Badge color="blue" />讲课</div>
        <div className="item"><Badge color="purple" />实验</div>
        <div className="item"><Badge color="green" />实践</div>
        <div className="item"><span className="tt-badge">1-2节</span> 表示跨两节</div>
      </div>
    )
  }

  render() {
    const { fileList, uploading, week, raw, loading } = this.state
    return (
      <div className="tt-wrap">
        <Title level={4} style={{ marginBottom: 8 }}>课表 PDF 解析 · 周课表视图</Title>

        <div className="tt-toolbar">
          {/* 左：上传解析 */}
          <div className="tt-panel">
            <Dragger
              name="file"
              accept="application/pdf"
              multiple={false}
              beforeUpload={(file)=>{ this.setState({ fileList:[file] }); return false }}
              onRemove={()=>this.setState({ fileList:[] })}
              fileList={fileList}
            >
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">拖拽 PDF 到这里，或点击上传</p>
              <p className="ant-upload-hint">解析后自动生成漂亮的课表</p>
            </Dragger>
            <Space style={{ marginTop: 10 }}>
              <Button
                type="primary"
                icon={<UploadOutlined />}
                onClick={this.handleParse}
                loading={uploading || loading}
                disabled={!fileList.length}
              >
                解析课表
              </Button>
              <Button icon={<ReloadOutlined />} onClick={()=>this.setState({ fileList:[], raw:[], events:[] })}>
                清空
              </Button>
              <Button icon={<DownloadOutlined />} onClick={this.exportCSV} disabled={!raw.length}>
                导出 CSV
              </Button>
            </Space>
          </div>

          {/* 右：筛选与说明 */}
          <div className="tt-panel">
            <Space wrap>
              <span>选择周次：</span>
              <InputNumber min={1} max={30} value={week}
                onChange={(v)=>{ this.setState({ week: v||1 }, ()=>this.rebuildEvents(v||1)) }} />
              <Tooltip title="根据课程的“周次”字段筛选，只显示该周上课的课程块">
                <Text type="secondary">（自动过滤非本周课程）</Text>
              </Tooltip>
            </Space>
            <Divider style={{ margin: '12px 0' }} />
            {this.exportTips()}
          </div>
        </div>

        <Divider />

        {/* 课表网格 */}
        <div className="tt-grid" aria-busy={loading}>
          {this.renderHeaderRow()}
          {this.renderTimeColumn()}
          {this.renderEmptySlots()}
          {this.renderBlocks()}
        </div>

        <div style={{ marginTop: 12, color: '#888' }}>
          提示：若有同一时间同一天多门课，系统会自动“左右并排”显示以提示冲突。
        </div>
      </div>
    )
  }
}
