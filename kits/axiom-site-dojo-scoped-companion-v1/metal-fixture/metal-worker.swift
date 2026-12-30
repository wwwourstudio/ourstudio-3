import Foundation
import Metal
func fail(_ reason: String) -> Never {
  FileHandle.standardError.write(Data(reason.utf8))
  exit(1)
}
guard CommandLine.arguments.count == 1 else { fail("No arguments permitted") }
guard let device = MTLCreateSystemDefaultDevice(), device.name == "Apple M1",
      let queue = device.makeCommandQueue() else { fail("Expected physical Apple M1 Metal device") }
let code = """
using namespace metal;
kernel void check(device uint *o [[buffer(0)]], uint i [[thread_position_in_grid]]) {
  o[i] = i*i+7u;
}
"""
do {
  let library = try device.makeLibrary(source: code, options: nil)
  guard let function = library.makeFunction(name: "check") else { fail("Missing fixed kernel") }
  let pipeline = try device.makeComputePipelineState(function: function)
  guard pipeline.maxTotalThreadsPerThreadgroup >= 64,
        let buffer = device.makeBuffer(length: 4096, options: .storageModeShared),
        let command = queue.makeCommandBuffer(), let encoder = command.makeComputeCommandEncoder()
     else { fail("Metal allocation or pipeline failed") }
  buffer.contents().initializeMemory(as: UInt8.self, repeating: 255, count: 4096)
  encoder.setComputePipelineState(pipeline)
  encoder.setBuffer(buffer, offset: 0, index: 0)
  encoder.dispatchThreads(MTLSize(width: 1024,height: 1,depth: 1), threadsPerThreadgroup: MTLSize(width: 64,height: 1,depth: 1))
  encoder.endEncoding()
  command.commit()
  command.waitUntilCompleted()
  guard command.status == .completed else { fail("Metal command failed") }
  let ptr = buffer.contents().bindMemory(to: UInt32.self, capacity: 1024)
  let values = (0..<1024).map { ptr[$0] }
  guard values.enumerated().allSatisfy({ i,value in value == UInt32(i*i+7) }) else { fail("GPU result mismatch") }
  let output: [String:Any] = ["device":device.name,"registryID":String(device.registryID),"backend":"metal","command":"completed","threadCount":1024,"groupSize":64,"bytes":4096,"values":values]
  let data = try JSONSerialization.data(withJSONObject: output, options: [.sortedKeys])
  print(String(data:data,encoding:.utf8)!)
} catch { fail("Metal error: \(error)") }
