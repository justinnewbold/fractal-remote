// Does CoreMIDI keep a process's list of devices fresh once the thread that
// FIRST touched CoreMIDI in that process has ended?
//
// Why it is asked: an iPhone copy of the app that restarted itself for a new
// version (expo-updates reloadAsync) could not see its Bluetooth adapter until
// it was force closed, and making a new MIDI client or MIDIRestart() in that
// copy changed nothing (Justin's logs, 22 November, 1 and 9 December 2026).
// A restart from inside the app ends React Native's JavaScript thread and
// starts another; the native module made its MIDI client from a synchronous
// function, which runs on that JavaScript thread. Apple's header says of
// MIDIClientCreate that notifications come "on the run loop which was current
// when MIDIClientCreate was first called".
//
// What it does: one process plays the app. In `side-first` the first CoreMIDI
// call is on a side thread with a run loop (the first JavaScript thread),
// which then ends; in `main-first` the first call is on the main thread and
// the same side thread comes and goes after it. Other processes (helpers,
// this same program) each publish one virtual MIDI destination, "probeA",
// "probeB" and so on, and the app's process is asked which it can see.
//
// Nothing here is in the app: no file under mobile/src or mobile/modules
// imports it. .github/workflows/midi-thread-check.yml runs it on a Mac and in
// an iPhone simulator, for free.
import CoreMIDI
import Foundation

setvbuf(stdout, nil, _IONBF, 0)

func say(_ s: String) { print(s) }
func here() -> String { Thread.isMainThread ? "main" : (Thread.current.name ?? "unnamed") }

func destinationNames() -> [String] {
  var out: [String] = []
  for i in 0..<MIDIGetNumberOfDestinations() {
    var s: Unmanaged<CFString>?
    MIDIObjectGetStringProperty(MIDIGetDestination(i), kMIDIPropertyName, &s)
    out.append((s?.takeRetainedValue() as String?) ?? "?")
  }
  return out
}
func probesSeen() -> [String] { destinationNames().filter { $0.hasPrefix("probe") }.sorted() }

let lock = NSLock()
var notes: [String] = []
func note(_ who: String) {
  let t = here()
  lock.lock()
  notes.append("\(who) on \(t)")
  lock.unlock()
}
func takeNotes() -> String {
  lock.lock()
  let n = notes
  notes = []
  lock.unlock()
  var counts: [String: Int] = [:]
  for x in n { counts[x, default: 0] += 1 }
  return counts.isEmpty ? "none" : counts.map { "\($0.key) ×\($0.value)" }.sorted().joined(separator: "; ")
}

@discardableResult
func makeClient(_ name: String) -> MIDIClientRef {
  var c = MIDIClientRef()
  let st = MIDIClientCreateWithBlock(name as CFString, &c) { _ in note(name) }
  say("  client \"\(name)\" made on \(here()): status \(st)")
  return c
}

/* Only ever called on the main thread. */
func runMain(_ seconds: Double) { RunLoop.main.run(until: Date().addingTimeInterval(seconds)) }

var helpers: [pid_t] = []
func spawnHelper(_ name: String) {
  let path = Bundle.main.executablePath ?? CommandLine.arguments[0]
  var pid: pid_t = 0
  let words: [String] = [path, "helper", name]
  var args: [UnsafeMutablePointer<CChar>?] = words.map { strdup($0) }
  args.append(nil)
  let pairs: [String] = ProcessInfo.processInfo.environment.map { "\($0.key)=\($0.value)" }
  var env: [UnsafeMutablePointer<CChar>?] = pairs.map { strdup($0) }
  env.append(nil)
  let rc = posix_spawn(&pid, path, nil, nil, &args, &env)
  say("  another process publishes \"\(name)\": spawn \(rc), pid \(pid)")
  if rc == 0 { helpers.append(pid) }
}
func endHelpers() { for p in helpers { kill(p, SIGTERM) } }

/* The stand-in for React Native's JavaScript thread: it has a run loop, makes a MIDI client, and ends when told. */
final class Side: Thread {
  let label: String
  let ready = DispatchSemaphore(value: 0)
  var stopping = false
  var firstCount = -1
  init(_ label: String) {
    self.label = label
    super.init()
    self.name = label
  }
  override func main() {
    makeClient("client of \(label)")
    firstCount = MIDIGetNumberOfDestinations()
    let timer = Timer(timeInterval: 0.05, repeats: true) { _ in }
    RunLoop.current.add(timer, forMode: .default)
    ready.signal()
    while !stopping { CFRunLoopRunInMode(.defaultMode, 0.1, false) }
    timer.invalidate()
    say("  thread \(label) has ended")
  }
  func end() {
    stopping = true
    while !isFinished { runMain(0.1) }
  }
}

func step(_ what: String) -> [String] {
  let seen = probesSeen()
  say("STEP \(what)")
  say("     probes this process sees: [\(seen.joined(separator: ", "))] · destinations in all: \(MIDIGetNumberOfDestinations()) · told of a change: \(takeNotes())")
  return seen
}

let mode = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : ""

if mode == "helper" {
  let name = CommandLine.arguments[2]
  let c = makeClient("helper for \(name)")
  var d = MIDIEndpointRef()
  let st = MIDIDestinationCreateWithProtocol(c, name as CFString, ._1_0, &d) { _, _ in }
  say("  helper: destination \"\(name)\" status \(st)")
  RunLoop.main.run(until: Date().addingTimeInterval(90))
  exit(0)
}

if mode == "side-first" {
  say("MODE side-first: CoreMIDI is first touched on a side thread with a run loop (the first JavaScript thread), which then ends, as at a restart from inside the app")
  let js1 = Side("js1")
  js1.start()
  js1.ready.wait()
  say("  destinations at the first look, on js1: \(js1.firstCount)")
  spawnHelper("probeA")
  runMain(5)
  let a = step("A, with js1 alive: probeA should be seen")
  js1.end()
  runMain(1)
  spawnHelper("probeB")
  runMain(5)
  let b = step("B, after js1 ended: is probeB seen?")
  makeClient("new client on main")
  runMain(4)
  let c = step("C, after a NEW client made on the main thread (the module's renew): is probeB seen now?")
  let js2 = Side("js2")
  js2.start()
  js2.ready.wait()
  runMain(4)
  let d = step("D, after a new side thread js2 made its own client (the restarted copy's JavaScript thread): is probeB seen now?")
  spawnHelper("probeC")
  runMain(5)
  let e = step("E, a third probe with js2 alive: is probeC seen?")
  say("  MIDIRestart: \(MIDIRestart())")
  runMain(6)
  let f = step("F, after MIDIRestart (renew, the hard way)")
  say("RESULT side-first: A \(a.contains("probeA") ? "saw probeA" : "DID NOT see probeA"); after the first thread ended, B \(b.contains("probeB") ? "saw probeB" : "DID NOT see probeB"); a new client on main, C \(c.contains("probeB") ? "saw it" : "did not"); a new thread's client, D \(d.contains("probeB") ? "saw it" : "did not"); E \(e.contains("probeC") ? "saw probeC" : "DID NOT see probeC"); after MIDIRestart, F saw [\(f.joined(separator: ", "))]")
  say(b.contains("probeB") && e.contains("probeC") ? "VERDICT side-first: the list STAYED FRESH after the first thread ended" : "VERDICT side-first: the list WENT STALE after the first thread ended")
  endHelpers()
  exit(0)
}

if mode == "main-first" {
  say("MODE main-first: CoreMIDI is first touched on the main thread; the same side thread then comes and goes")
  makeClient("first client, on main")
  say("  destinations at the first look, on main: \(MIDIGetNumberOfDestinations())")
  let js1 = Side("js1")
  js1.start()
  js1.ready.wait()
  spawnHelper("probeA")
  runMain(5)
  let a = step("A, with js1 alive: probeA should be seen")
  js1.end()
  runMain(1)
  spawnHelper("probeB")
  runMain(5)
  let b = step("B, after js1 ended: is probeB seen?")
  let js2 = Side("js2")
  js2.start()
  js2.ready.wait()
  spawnHelper("probeC")
  runMain(5)
  let c = step("C, with a second side thread alive: is probeC seen?")
  js2.end()
  spawnHelper("probeD")
  Thread.sleep(forTimeInterval: 5)
  let d = step("D, five seconds on with the main run loop NOT run: is probeD seen? (it shows whether the run loop is what carries the news)")
  runMain(2)
  let e = step("E, after the main run loop ran again: is probeD seen?")
  say("RESULT main-first: A \(a.contains("probeA") ? "saw probeA" : "DID NOT see probeA"); after the side thread ended, B \(b.contains("probeB") ? "saw probeB" : "DID NOT see probeB"); C \(c.contains("probeC") ? "saw probeC" : "DID NOT see probeC"); with the main run loop not run, D \(d.contains("probeD") ? "saw probeD" : "did not see probeD"); once it ran, E \(e.contains("probeD") ? "saw probeD" : "DID NOT see probeD")")
  say(b.contains("probeB") && c.contains("probeC") && e.contains("probeD") ? "VERDICT main-first: the list STAYED FRESH after the side thread ended" : "VERDICT main-first: the list WENT STALE")
  endHelpers()
  exit(0)
}

say("usage: probe side-first | main-first")
exit(2)
