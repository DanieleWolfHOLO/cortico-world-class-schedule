/**
 * 「课程表」—— Coopanion 扩展入口。
 *
 * 契约（Cortico world api 6）：
 *   - package.json 的 `cortico.kind` = world、`api` = 6；
 *   - 默认导出要有 id / label / defaults() / create()；
 *   - create(ctx) 的 WorldContext 提供 cfg / dataDir / botDir / persist()；
 *   - 实例实现 start(host) / stop() / envPromptVars() / tools()，webUi() 可选。
 * 不 import `cortico/*`：纯 ESM，不依赖宿主的 tsx 解析链。
 */
import { ClassScheduleWorld, ID, TOOLS } from './world.js';

/** 工具的一句话摘要（面板/市场里显示），和 TOOLS 一一对应。 */
const SUMMARY = {
  schedule_today: { zh: '读今天几节课、各自的时间和教室。', en: 'Reads today’s classes with times and rooms.' },
  schedule_next: { zh: '读下一节课是什么、还有多少分钟。', en: 'Reads the next class and how long until it starts.' },
  schedule_week: { zh: '读现在是第几周、学期名和开学日。', en: 'Reads the current week, term name and term start date.' },
  schedule_import: {
    zh: '把识别好的课程写进课表文件（校验、备份、落盘）。',
    en: 'Writes recognised courses into the schedule file (validate, back up, save).',
  },
};

export const CLASS_SCHEDULE = {
  id: ID,
  label: '适人大学课程表Pro',
  defaults: () => ({
    enabled: true,
    /** 空 = 用 dataDir/schedule.json；填了就按这个绝对路径读。 */
    schedulePath: '',
    /** 上课前多少分钟推事件。 */
    leadMinutes: 15,
    /** 每天第一跳推「今天有什么课」。 */
    dayPlan: true,
    /** 登录窗口默认打开的网址；空 = about:blank，让用户自己输。 */
    loginUrl: '',
    /** 指定浏览器程序；空 = 自动找 Chrome / Edge。 */
    browserPath: '',
  }),
  create: (ctx) => new ClassScheduleWorld({ dataDir: ctx.dataDir, cfg: ctx.cfg }),
  describe: {
    // 工具清单要和实例 tools() 对得上，否则宿主会告警「工具不在 describe.tools 里」。
    tools: TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: t.parameters,
      tags: t.tags,
      summary: SUMMARY[t.name],
    })),
    events: [
      {
        type: 'schedule.before_class',
        description: {
          zh: '上课前 N 分钟推一条：什么课、几点、在哪。同一节课只推一次。',
          en: 'Pushed N minutes before class: which course, what time, where. Once per class.',
        },
        trigger: 'push',
        tags: ['snapshot'],
      },
      {
        type: 'schedule.day_plan',
        description: {
          zh: '每天第一次心跳时的当日概览；没课也说。',
          en: 'Daily overview on the first heartbeat of the day.',
        },
        trigger: 'push',
        tags: ['snapshot'],
      },
      {
        type: 'schedule.grabbed',
        description: {
          zh: '在登录窗口里自动认出课表页时推一次，正文是压好的课表格子。',
          en: 'Pushed once when the timetable page is detected; body holds the compressed grid.',
        },
        trigger: 'push',
        tags: ['snapshot'],
      },
    ],
  },
};

export { ClassScheduleWorld, TOOLS };
export default CLASS_SCHEDULE;
