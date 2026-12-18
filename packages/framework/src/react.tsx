import { Component, type PropsWithChildren, type ReactNode } from 'react'
export class ErrorBoundary extends Component<
  PropsWithChildren<{ fallback: ReactNode }>,
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <div role="alert">{this.props.fallback}</div> : this.props.children
  }
}
