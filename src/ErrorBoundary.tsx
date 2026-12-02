import { Component, type ReactNode } from 'react'

/** 兜底：页面出错时显示提示，而不是一片空白 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidCatch(err: unknown) {
    console.error(err)
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid min-h-screen place-items-center bg-ink-950 px-6 text-center text-white">
        <div>
          <div className="font-display text-3xl font-black">页面开小差了</div>
          <p className="mt-3 text-white/60">请刷新重试；如果一直出现，请联系网站管理员。</p>
          <button
            onClick={() => location.reload()}
            className="cut mt-6 min-h-12 bg-white px-8 font-black tracking-widest text-ink-950"
          >
            刷新页面
          </button>
        </div>
      </div>
    )
  }
}
