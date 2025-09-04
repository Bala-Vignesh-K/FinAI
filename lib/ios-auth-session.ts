import { Capacitor } from '@capacitor/core'

type StartParams = {
  url: string
  callbackScheme: string
  preferEphemeral?: boolean
}

type StartResult = {
  url: string
}

export const startAuthSession = async (params: StartParams): Promise<StartResult> => {
  if (Capacitor.getPlatform() !== 'ios') {
    throw new Error('startAuthSession is iOS-only')
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plugin: any = (window as any)?.Capacitor?.Plugins?.AuthSessionPlugin
  if (plugin && typeof plugin.start === 'function') {
    return plugin.start(params)
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const core: any = await import('@capacitor/core')
  if (core?.registerPlugin) {
    const auth = core.registerPlugin('AuthSessionPlugin')
    return auth.start(params)
  }
  throw new Error('AuthSessionPlugin not available on iOS')
}
