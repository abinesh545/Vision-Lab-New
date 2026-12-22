import { g } from './helpers';

const S = 'Software integration';
const V = 'Algorithms';
const M = 'Metrology & integration';

export const SOFTWARE_TERMS = [
  g('SDK', 'Software development kit with libraries and examples for camera control and acquisition.', 'm23', S, ['software development kit']),
  g('Device driver', 'OS kernel component that handles communication with hardware (USB, NIC, frame grabber).', 'm23', S, ['driver']),
  g('Node map', 'Tree of GenICam features built from the camera XML, accessed by name (e.g. ExposureTime).', 'm23', S, ['nodemap', 'feature tree']),
  g('Buffer queue', 'List of buffers handed to the transport layer for filling, then returned to the application.', 'm23', S),
  g('Acquisition callback', 'User function invoked when a new buffer is ready; must return quickly.', 'm23', S, ['image event']),
  g('Producer-consumer pattern', 'Threading pattern where an acquisition thread queues images and worker threads process them.', 'm23', S),
  g('Timestamp', 'Camera clock value attached to each frame, used to detect gaps and correlate events.', 'm23', S, ['Timestamp', 'TimestampLatch']),
  g('Thresholding', 'Converting a grey image to binary by comparing each pixel with a threshold (fixed, Otsu or adaptive).', 'm24', V, ['binarisation', 'Otsu']),
  g('Blob analysis', 'Connected-component labelling of a binary image and measuring area, centroid and shape of each region.', 'm24', V, ['connected components']),
  g('Edge detection', 'Finding positions of strong intensity gradients (Sobel, Canny).', 'm24', V, ['Canny', 'Sobel']),
  g('Sub-pixel accuracy', 'Locating edges or features with precision finer than one pixel by interpolating intensity profiles.', 'm24', V),
  g('Template matching', 'Locating a reference pattern in an image by correlation (e.g. normalised cross-correlation).', 'm24', V, ['pattern matching', 'NCC']),
  g('Morphology', 'Shape-based binary/grey operations such as erosion, dilation, opening and closing.', 'm24', V, ['erosion', 'dilation']),
  g('Convolution', 'Neighbourhood operation computing a weighted sum with a kernel; basis of filtering.', 'm24', V, ['kernel', 'filter']),
  g('Gaussian blur', 'Low-pass smoothing with a Gaussian kernel that reduces noise while preserving structure better than a box filter.', 'm24', V),
  g('Histogram', 'Distribution of pixel values; used for exposure checks and thresholding.', 'm24', V),
  g('Hough transform', 'Voting technique to detect parametric shapes such as lines and circles.', 'm24', V),
  g('Camera calibration', 'Estimating intrinsic (focal length, principal point, distortion) and extrinsic (pose) parameters from target images.', 'm24', V, ['intrinsics', 'extrinsics']),
  g('Homography', '3×3 projective transform mapping one plane to another; used for planar perspective correction.', 'm24', V),
  g('Hand-eye calibration', 'Determining the transformation between camera and robot coordinate frames.', 'm24', V),
  g('Measurement uncertainty', 'Parameter characterising the dispersion of values reasonably attributed to the measurand (GUM).', 'm24', M, ['GUM', 'uncertainty budget']),
  g('Repeatability', 'Closeness of agreement between repeated measurements under the same conditions.', 'm24', M),
  g('Accuracy', 'Closeness of agreement between a measured value and the true (reference) value.', 'm24', M, ['trueness']),
  g('Gauge R&R', 'Study quantifying repeatability and reproducibility of a measurement system relative to tolerance.', 'm24', M, ['GR&R', 'MSA']),
  g('Nyquist sampling', 'To resolve a feature it must be sampled by at least two pixels; practical vision uses 3–4 or more.', 'm24', M, ['Nyquist']),
  g('PLC', 'Programmable logic controller that executes machine control logic and receives vision results.', 'm25', M, ['programmable logic controller']),
  g('PROFINET', 'Industrial Ethernet protocol (PI) for real-time communication between PLCs and devices.', 'm25', M),
  g('EtherNet/IP', 'Industrial Ethernet protocol (ODVA) based on CIP over TCP/UDP.', 'm25', M, ['EIP']),
  g('Cycle time', 'Time available per part or operation; the vision chain must complete within it.', 'm25', M),
  g('Reject window', 'Time/position range in which a defective part can still be diverted after inspection.', 'm25', M),
];
