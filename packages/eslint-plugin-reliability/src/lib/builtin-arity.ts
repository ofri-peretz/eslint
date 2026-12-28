/**
 * Arity of built-in functions and constructors, from eslint-plugin-unicorn 81.0.2 (MIT, Sindre Sorhus).
 * Key: `n` exactly, `a-b` a range (`-b` at most, `a-` at least), `a|b` one of.
 */
const CALLS: Record<string, string> = {
  '0':
    'Date blur close focus print stop caches.keys crypto.randomUUID console.clear console.groupEnd' +
    ' ' +
    'document.captureEvents document.clear document.close document.createDocumentFragment' +
    ' ' +
    'document.createRange document.exitFullscreen document.exitPictureInPicture document.exitPointerLock' +
    ' ' +
    'document.getSelection document.hasFocus document.hasStorageAccess document.releaseEvents' +
    ' ' +
    'document.requestStorageAccess getSelection history.back history.forward indexedDB.databases' +
    ' ' +
    'location.reload navigation.entries navigator.clearAppBadge navigator.clipboard.readText' +
    ' ' +
    'navigator.credentials.preventSilentAccess navigator.getGamepads' +
    ' ' +
    'navigator.gpu.getPreferredCanvasFormat navigator.javaEnabled navigator.locks.query' +
    ' ' +
    'navigator.mediaDevices.enumerateDevices navigator.serviceWorker.getRegistrations' +
    ' ' +
    'navigator.storage.estimate navigator.storage.getDirectory navigator.storage.persist' +
    ' ' +
    'navigator.storage.persisted PublicKeyCredential.getClientCapabilities' +
    ' ' +
    'PublicKeyCredential.isConditionalMediationAvailable' +
    ' ' +
    'PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable Atomics.pause Date.now Math.random' +
    ' ' +
    'performance.clearResourceTimings performance.getEntries performance.now performance.toJSON' +
    ' ' +
    'Promise.withResolvers process.abort process.availableMemory process.constrainedMemory process.cwd' +
    ' ' +
    'process.disconnect process.getActiveResourcesInfo process.getegid process.geteuid process.getgid' +
    ' ' +
    'process.getgroups process.getuid process.hasUncaughtExceptionCaptureCallback process.hrtime.bigint' +
    ' ' +
    'process.memoryUsage process.memoryUsage.rss process.resourceUsage process.uptime scheduler.yield' +
    ' ' +
    'screen.orientation.unlock speechSynthesis.cancel speechSynthesis.getVoices speechSynthesis.pause' +
    ' ' +
    'speechSynthesis.resume Response.error Temporal.Now.instant Temporal.Now.timeZoneId' +
    ' ' +
    'localStorage.clear sessionStorage.clear',
  '0-1':
    'Boolean Number String Symbol eval alert clearInterval clearTimeout confirm AbortSignal.abort' +
    ' ' +
    'console.count console.countReset console.time console.timeEnd document.startViewTransition' +
    ' ' +
    'cookieStore.get cookieStore.getAll history.go navigation.back navigation.forward navigation.reload' +
    ' ' +
    'navigator.canShare navigator.clipboard.read navigator.credentials.create navigator.credentials.get' +
    ' ' +
    'navigator.gpu.requestAdapter navigator.mediaSession.setPositionState' +
    ' ' +
    'navigator.mediaDevices.getDisplayMedia navigator.requestMIDIAccess' +
    ' ' +
    'navigator.scheduling.isInputPending navigator.serviceWorker.getRegistration navigator.setAppBadge' +
    ' ' +
    'navigator.share navigator.wakeLock.request Notification.requestPermission Intl.getCanonicalLocales' +
    ' ' +
    'performance.clearMarks performance.clearMeasures Promise.reject Promise.resolve process.cpuUsage' +
    ' ' +
    'process.exit process.hrtime process.loadEnvFile process.report.getReport process.threadCpuUsage' +
    ' ' +
    'process.umask Temporal.Now.plainDateISO Temporal.Now.plainDateTimeISO Temporal.Now.plainTimeISO' +
    ' ' +
    'Temporal.Now.zonedDateTimeISO DOMPoint.fromPoint DOMPointReadOnly.fromPoint DOMMatrix.fromMatrix' +
    ' ' +
    'DOMMatrixReadOnly.fromMatrix DOMRect.fromRect DOMRectReadOnly.fromRect',
  '0-2':
    'RegExp scroll scrollBy scrollTo prompt console.dir console.table Intl.Collator Intl.DateTimeFormat' +
    ' ' +
    'Intl.Collator.supportedLocalesOf Intl.DateTimeFormat.supportedLocalesOf' +
    ' ' +
    'Intl.DisplayNames.supportedLocalesOf Intl.DurationFormat.supportedLocalesOf' +
    ' ' +
    'Intl.ListFormat.supportedLocalesOf Intl.NumberFormat.supportedLocalesOf' +
    ' ' +
    'Intl.PluralRules.supportedLocalesOf Intl.RelativeTimeFormat.supportedLocalesOf' +
    ' ' +
    'Intl.Segmenter.supportedLocalesOf Intl.NumberFormat process.report.writeReport',
  '0-3':
    'Error EvalError RangeError ReferenceError SyntaxError TypeError URIError open document.open',
  '0-6': 'console.timeStamp',
  '1':
    'BigInt decodeURI decodeURIComponent encodeURI encodeURIComponent escape isFinite isNaN parseFloat' +
    ' ' +
    'queueMicrotask atob btoa clearImmediate dispatchEvent unescape cancelAnimationFrame' +
    ' ' +
    'cancelIdleCallback matchMedia reportError requestAnimationFrame Buffer.allocUnsafe' +
    ' ' +
    'Buffer.allocUnsafeSlow Buffer.isBuffer Buffer.isEncoding AbortSignal.any AbortSignal.timeout' +
    ' ' +
    'AudioDecoder.isConfigSupported AudioEncoder.isConfigSupported caches.delete caches.has caches.open' +
    ' ' +
    'crypto.getRandomValues CSS.escape CSSNumericValue.parse CSS.registerProperty customElements.get' +
    ' ' +
    'customElements.getName customElements.upgrade customElements.whenDefined document.adoptNode' +
    ' ' +
    'document.createAttribute document.createCDATASection document.createComment document.createEvent' +
    ' ' +
    'document.createNSResolver document.createTextNode document.getElementById' +
    ' ' +
    'document.getElementsByClassName document.getElementsByName document.getElementsByTagName' +
    ' ' +
    'document.queryCommandEnabled document.queryCommandIndeterm document.queryCommandState' +
    ' ' +
    'document.queryCommandSupported document.queryCommandValue document.querySelector' +
    ' ' +
    'document.querySelectorAll cookieStore.delete ImageDecoder.isTypeSupported IDBKeyRange.only' +
    ' ' +
    'location.assign location.replace MediaRecorder.isTypeSupported MediaSource.isTypeSupported' +
    ' ' +
    'navigation.updateCurrentEntry navigator.clipboard.write navigator.clipboard.writeText' +
    ' ' +
    'navigator.credentials.store navigator.geolocation.clearWatch navigator.mediaSession.setCameraActive' +
    ' ' +
    'navigator.mediaSession.setMicrophoneActive navigator.mediaSession.setScreenshareActive' +
    ' ' +
    'navigator.mediaDevices.getUserMedia navigator.permissions.query navigator.vibrate' +
    ' ' +
    'PublicKeyCredential.parseCreationOptionsFromJSON PublicKeyCredential.parseRequestOptionsFromJSON' +
    ' ' +
    'PublicKeyCredential.signalAllAcceptedCredentials PublicKeyCredential.signalCurrentUserDetails' +
    ' ' +
    'PublicKeyCredential.signalUnknownCredential trustedTypes.isHTML trustedTypes.isScript' +
    ' ' +
    'trustedTypes.isScriptURL Array.isArray ArrayBuffer.isView Atomics.isLockFree Date.parse' +
    ' ' +
    'Intl.supportedValuesOf Iterator.from JSON.isRawJSON JSON.rawJSON Math.abs Math.acos Math.acosh' +
    ' ' +
    'Math.asin Math.asinh Math.atan Math.atanh Math.cbrt Math.ceil Math.clz32 Math.cos Math.cosh Math.exp' +
    ' ' +
    'Math.expm1 Math.floor Math.f16round Math.fround Math.log Math.log1p Math.log10 Math.log2 Math.round' +
    ' ' +
    'Math.sign Math.sin Math.sinh Math.sqrt Math.sumPrecise Math.tan Math.tanh Math.trunc Number.isFinite' +
    ' ' +
    'Number.isInteger Number.isNaN Number.isSafeInteger Number.parseFloat Object.entries Object.freeze' +
    ' ' +
    'Object.fromEntries Object.getOwnPropertyDescriptors Object.getOwnPropertyNames' +
    ' ' +
    'Object.getOwnPropertySymbols Object.getPrototypeOf Object.isExtensible Object.isFrozen' +
    ' ' +
    'Object.isSealed Object.keys Object.preventExtensions Object.seal Object.values' +
    ' ' +
    'performance.getEntriesByType performance.setResourceTimingBufferSize Promise.all Promise.allSettled' +
    ' ' +
    'Promise.any Promise.race process.chdir process.finalization.unregister process.getBuiltinModule' +
    ' ' +
    'process.ref process.setegid process.seteuid process.setgid process.setgroups' +
    ' ' +
    'process.setSourceMapsEnabled process.setuid process.setUncaughtExceptionCaptureCallback' +
    ' ' +
    'process.unref Reflect.getPrototypeOf Reflect.isExtensible Reflect.ownKeys Reflect.preventExtensions' +
    ' ' +
    'RegExp.escape screen.orientation.lock speechSynthesis.speak Symbol.for Symbol.keyFor' +
    ' ' +
    'Temporal.Instant.fromEpochMilliseconds Temporal.Instant.fromEpochNanoseconds URL.createObjectURL' +
    ' ' +
    'URL.revokeObjectURL VideoDecoder.isConfigSupported VideoEncoder.isConfigSupported' +
    ' ' +
    'WebAssembly.Module.exports WebAssembly.Module.imports CSS.number CSS.percent CSS.cap CSS.ch CSS.em' +
    ' ' +
    'CSS.ex CSS.ic CSS.lh CSS.rcap CSS.rch CSS.rem CSS.rex CSS.ric CSS.rlh CSS.vw CSS.vh CSS.vi CSS.vb' +
    ' ' +
    'CSS.vmin CSS.vmax CSS.svw CSS.svh CSS.svi CSS.svb CSS.svmin CSS.svmax CSS.lvw CSS.lvh CSS.lvi' +
    ' ' +
    'CSS.lvb CSS.lvmin CSS.lvmax CSS.dvw CSS.dvh CSS.dvi CSS.dvb CSS.dvmin CSS.dvmax CSS.cqw CSS.cqh' +
    ' ' +
    'CSS.cqi CSS.cqb CSS.cqmin CSS.cqmax CSS.cm CSS.mm CSS.Q CSS.in CSS.pt CSS.pc CSS.px CSS.deg CSS.grad' +
    ' ' +
    'CSS.rad CSS.turn CSS.s CSS.ms CSS.Hz CSS.kHz CSS.dpi CSS.dpcm CSS.dppx CSS.fr' +
    ' ' +
    'DOMMatrix.fromFloat32Array DOMMatrix.fromFloat64Array DOMMatrixReadOnly.fromFloat32Array' +
    ' ' +
    'DOMMatrixReadOnly.fromFloat64Array localStorage.getItem localStorage.key localStorage.removeItem' +
    ' ' +
    'sessionStorage.getItem sessionStorage.key sessionStorage.removeItem Temporal.Duration.from' +
    ' ' +
    'Temporal.Instant.from',
  '1-': 'setImmediate setInterval setTimeout Object.assign Promise.try process.nextTick String.raw',
  '1-2':
    'fetch parseInt structuredClone requestIdleCallback Buffer.byteLength Buffer.concat caches.match' +
    ' ' +
    'document.createElement document.importNode IDBKeyRange.lowerBound IDBKeyRange.upperBound' +
    ' ' +
    'indexedDB.deleteDatabase indexedDB.open navigation.navigate navigation.traverseTo' +
    ' ' +
    'navigator.serviceWorker.register trustedTypes.createPolicy Iterator.zip Iterator.zipKeyed JSON.parse' +
    ' ' +
    'navigator.sendBeacon Number.parseInt Object.create performance.getEntriesByName performance.mark' +
    ' ' +
    'process.kill process.permission.has scheduler.postTask Response.json Response.redirect URL.canParse' +
    ' ' +
    'URL.parse WebAssembly.compile WebAssembly.compileStreaming WebAssembly.validate' +
    ' ' +
    'Temporal.PlainDate.from Temporal.PlainDateTime.from Temporal.PlainTime.from' +
    ' ' +
    'Temporal.PlainYearMonth.from Temporal.ZonedDateTime.from Temporal.PlainMonthDay.from',
  '1-3':
    'AggregateError postMessage Buffer.alloc Buffer.copyBytesFrom Buffer.from document.createNodeIterator' +
    ' ' +
    'document.createTreeWalker document.execCommand navigator.geolocation.getCurrentPosition' +
    ' ' +
    'navigator.geolocation.watchPosition Array.from Array.fromAsync JSON.stringify performance.measure' +
    ' ' +
    'process.execve WebAssembly.instantiate WebAssembly.instantiateStreaming Int8Array.from' +
    ' ' +
    'Uint8Array.from Uint8ClampedArray.from Int16Array.from Uint16Array.from Int32Array.from' +
    ' ' +
    'Uint32Array.from Float16Array.from Float32Array.from Float64Array.from BigInt64Array.from' +
    ' ' +
    'BigUint64Array.from',
  '1-4': 'process.emitWarning process.send',
  '1-7': 'Date.UTC',
  '1|2': 'CSS.supports cookieStore.set',
  '1|2|5|6': 'createImageBitmap',
  '2':
    'moveBy moveTo resizeBy resizeTo Buffer.compare crypto.subtle.digest crypto.subtle.exportKey' +
    ' ' +
    'CSSStyleValue.parse CSSStyleValue.parseAll document.caretRangeFromPoint document.createAttributeNS' +
    ' ' +
    'document.createProcessingInstruction document.elementFromPoint document.elementsFromPoint' +
    ' ' +
    'document.getElementsByTagNameNS indexedDB.cmp navigator.mediaSession.setActionHandler' +
    ' ' +
    'navigator.registerProtocolHandler navigator.requestMediaKeySystemAccess Atomics.load BigInt.asIntN' +
    ' ' +
    'BigInt.asUintN Map.groupBy Math.atan2 Math.imul Math.pow Object.defineProperties' +
    ' ' +
    'Object.getOwnPropertyDescriptor Object.groupBy Object.hasOwn Object.is Object.setPrototypeOf' +
    ' ' +
    'process.finalization.register process.finalization.registerBeforeExit process.initgroups' +
    ' ' +
    'Reflect.deleteProperty Reflect.getOwnPropertyDescriptor Reflect.has Reflect.setPrototypeOf' +
    ' ' +
    'WebAssembly.Module.customSections localStorage.setItem sessionStorage.setItem' +
    ' ' +
    'Temporal.Instant.compare Temporal.PlainDate.compare Temporal.PlainDateTime.compare' +
    ' ' +
    'Temporal.PlainTime.compare Temporal.PlainYearMonth.compare Temporal.ZonedDateTime.compare',
  '2-3':
    'addEventListener SuppressedError removeEventListener crypto.subtle.deriveBits customElements.define' +
    ' ' +
    'document.caretPositionFromPoint document.createElementNS history.pushState history.replaceState' +
    ' ' +
    'trustedTypes.getPropertyType Atomics.notify process.dlopen Reflect.construct Reflect.get' +
    ' ' +
    'Temporal.Duration.compare',
  '2-4': 'IDBKeyRange.bound trustedTypes.getAttributeType',
  '2|3': 'navigator.locks.request',
  '3':
    'crypto.subtle.decrypt crypto.subtle.encrypt crypto.subtle.generateKey crypto.subtle.sign Atomics.add' +
    ' ' +
    'Atomics.and Atomics.exchange Atomics.or Atomics.store Atomics.sub Atomics.xor Object.defineProperty' +
    ' ' +
    'Reflect.apply Reflect.defineProperty',
  '3-4': 'Atomics.wait Atomics.waitAsync Reflect.set',
  '4': 'crypto.subtle.verify crypto.subtle.wrapKey Atomics.compareExchange',
  '5': 'crypto.subtle.deriveKey crypto.subtle.importKey',
  '7': 'crypto.subtle.unwrapKey',
};
const CONSTRUCTORS: Record<string, string> = {
  '0':
    'AbortController AsyncDisposableStack DataTransfer DocumentFragment DOMParser DisposableStack' +
    ' ' +
    'EventTarget FileReader MessageChannel MediaSource Range TextEncoder TextEncoderStream VTTRegion' +
    ' ' +
    'XMLHttpRequest XPathEvaluator XMLSerializer XSLTProcessor',
  '0-1':
    'Audio AudioContext Boolean Comment CSSStyleSheet DocumentTimeline DOMMatrix DOMMatrixReadOnly' +
    ' ' +
    'Headers Map MediaMetadata MediaStream Number Path2D RTCIceCandidate RTCPeerConnection Sanitizer' +
    ' ' +
    'ScrollTimeline Set SpeechSynthesisUtterance String TaskController Text URLSearchParams' +
    ' ' +
    'VideoColorSpace ViewTimeline WeakMap WeakSet',
  '0-10': 'Temporal.Duration',
  '0-2':
    'Animation Blob DOMException FormData Image Intl.Collator Intl.DateTimeFormat Intl.DurationFormat' +
    ' ' +
    'Intl.ListFormat Intl.NumberFormat Intl.PluralRules Intl.RelativeTimeFormat Intl.Segmenter' +
    ' ' +
    'ReadableStream RegExp Response TextDecoder TextDecoderStream WebTransportError WritableStream',
  '0-3':
    'Error EvalError RangeError ReferenceError SyntaxError TransformStream TypeError URIError URLPattern' +
    ' ' +
    'Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array Float16Array' +
    ' ' +
    'Float32Array Float64Array BigInt64Array BigUint64Array WebAssembly.CompileError' +
    ' ' +
    'WebAssembly.LinkError WebAssembly.RuntimeError',
  '0-4': 'DOMPoint DOMPointReadOnly DOMQuad DOMRect DOMRectReadOnly Option',
  '0-6': 'Temporal.PlainTime',
  '0-7': 'Date',
  '1':
    'AudioBuffer AudioData AudioDecoder AudioEncoder BroadcastChannel ByteLengthQueuingStrategy' +
    ' ' +
    'CompressionStream CountQueuingStrategy CSSKeywordValue CSSMathInvert CSSMathNegate CSSPerspective' +
    ' ' +
    'CSSSkewX CSSSkewY CSSTransformValue CSSUnparsedValue DecompressionStream EncodedAudioChunk' +
    ' ' +
    'EncodedVideoChunk FinalizationRegistry GPUInternalError GPUOutOfMemoryError GPUValidationError' +
    ' ' +
    'ImageCapture ImageDecoder MutationObserver PerformanceObserver Promise ReadableStreamBYOBReader' +
    ' ' +
    'ResizeObserver RTCSessionDescription StaticRange Temporal.Instant Touch VideoDecoder VideoEncoder' +
    ' ' +
    'WebAssembly.Memory WebAssembly.Tag WeakRef',
  '1-2':
    'ArrayBuffer ClipboardItem CustomEvent CSSMatrixComponent CSSVariableReferenceValue Event EventSource' +
    ' ' +
    'IntersectionObserver Intl.Locale MediaRecorder Notification OverconstrainedError PerformanceMark' +
    ' ' +
    'ReportingObserver Request RTCError SharedArrayBuffer URL VideoFrame WebSocket WebTransport' +
    ' ' +
    'WebAssembly.Global WebAssembly.Instance WebAssembly.Module WebAssembly.Table Worker SharedWorker' +
    ' ' +
    'AnimationPlaybackEvent AnimationEvent ClipboardEvent CloseEvent CommandEvent CompositionEvent' +
    ' ' +
    'ContentVisibilityAutoStateChangeEvent CookieChangeEvent DeviceMotionEvent DeviceOrientationEvent' +
    ' ' +
    'DragEvent ErrorEvent FocusEvent FontFaceSetLoadEvent GamepadEvent HashChangeEvent' +
    ' ' +
    'IDBVersionChangeEvent InputEvent KeyboardEvent MIDIConnectionEvent MIDIMessageEvent' +
    ' ' +
    'MediaEncryptedEvent MediaQueryListEvent MessageEvent MouseEvent PageRevealEvent PageSwapEvent' +
    ' ' +
    'PageTransitionEvent PaymentMethodChangeEvent PaymentRequestUpdateEvent PointerEvent PopStateEvent' +
    ' ' +
    'ProgressEvent RTCDTMFToneChangeEvent RTCPeerConnectionIceEvent SecurityPolicyViolationEvent' +
    ' ' +
    'StorageEvent SubmitEvent TouchEvent TransitionEvent ToggleEvent TrackEvent UIEvent WebGLContextEvent' +
    ' ' +
    'WheelEvent AnalyserNode AudioBufferSourceNode BiquadFilterNode ChannelMergerNode ChannelSplitterNode' +
    ' ' +
    'ConstantSourceNode ConvolverNode DelayNode DynamicsCompressorNode GainNode' +
    ' ' +
    'MediaStreamAudioDestinationNode OscillatorNode PannerNode PeriodicWave StereoPannerNode' +
    ' ' +
    'WaveShaperNode',
  '1-3': 'AggregateError Buffer DataView KeyframeEffect RTCRtpScriptTransform',
  '1|3': 'OfflineAudioContext',
  '1|4': 'CSSRotate',
  '2':
    'CSSSkew CSSUnitValue GPUPipelineError IIRFilterNode Intl.DisplayNames MediaElementAudioSourceNode' +
    ' ' +
    'MediaStreamAudioSourceNode OffscreenCanvas Proxy AudioProcessingEvent BlobEvent FormDataEvent' +
    ' ' +
    'GPUUncapturedErrorEvent MediaKeyMessageEvent MediaStreamTrackEvent NavigateEvent' +
    ' ' +
    'NavigationCurrentEntryChangeEvent OfflineAudioCompletionEvent PictureInPictureEvent' +
    ' ' +
    'PromiseRejectionEvent RTCDataChannelEvent RTCErrorEvent RTCPeerConnectionIceErrorEvent RTCTrackEvent' +
    ' ' +
    'SpeechRecognitionErrorEvent SpeechRecognitionEvent SpeechSynthesisErrorEvent SpeechSynthesisEvent' +
    ' ' +
    'TaskPriorityChangeEvent',
  '2-3':
    'AudioWorkletNode CSSScale CSSTranslate File FontFace PaymentRequest SuppressedError' +
    ' ' +
    'Temporal.ZonedDateTime WebAssembly.Exception',
  '2-4': 'Temporal.PlainMonthDay Temporal.PlainYearMonth',
  '2|3|4': 'ImageData',
  '3': 'CSSMathClamp VTTCue',
  '3-10': 'Temporal.PlainDateTime',
  '3-4': 'Temporal.PlainDate',
};

export interface Arity {
  min: number;
  max: number;
  counts?: number[];
}

function parse(spec: string): Arity {
  if (spec.includes('|')) {
    const counts = spec.split('|').map(Number);
    return { min: Math.min(...counts), max: Math.max(...counts), counts };
  }
  const [min, max = min] = spec.split('-') as [string, string | undefined];
  return { min: Number(min), max: max === '' ? Infinity : Number(max) };
}

const index = (groups: Record<string, string>) =>
  new Map(
    Object.entries(groups).flatMap(([spec, names]) =>
      names.split(' ').map((name) => [name, parse(spec)] as const),
    ),
  );

export const CALL_ARITY = index(CALLS);
export const CONSTRUCTOR_ARITY = index(CONSTRUCTORS);
