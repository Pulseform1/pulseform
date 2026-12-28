/* how far each arm is moved at each key of each piece of acting (acts.js), for each of them. made by fit.cjs: do not edit by hand */
export const FIT = {
  vesper: {
    a_pick: [0, 0, {Rax: 0.032, Rpx: 0.625, Rpy: 0.5, Rwf: -4.5, Lax: 0.032, Lpz: 0.5, Lwf: 18, Lwt: 28}, {Rax: 0.026, Rpx: 1, Rpy: 0.4, Rwf: -3.6, Lax: 0.058, Lpz: -0.1, Lwf: 14.4, Lwt: 22.4}],
    a_take: [0, 0, 0, {Rax: 0.016, Ray: 0.016}],
    a_lean: [0, 0, {Rax: 0.016, Ray: -0.008, Raz: -0.024, Rpy: 0.375, Rpz: 0.5, Rwt: -7, Rwd: 8, Lax: 0.032, Lay: 0.032}],
    a_folded: [0, 0, {Rax: 0.04, Ray: -0.032, Raz: 0.032, Rpx: -0.125, Rpz: -0.625, Rwf: -13.5, Rwt: 7, Rwd: 16, Lay: 0.032, Lpx: 0.125}],
    a_neck: [0, 0, 0, {Rax: 0.024}, 0, {Rax: 0.027}],
    a_new: [0, 0, {Rax: 0.008}],
    a_puff: [0, 0, {Rax: 0.016, Ray: 0.008, Raz: 0.016, Rpy: 0.5, Rpz: 0.5, Rwf: 18, Lax: 0.008, Lay: 0.032, Lpx: -0.25}],
    a_empty: [0, {Lax: 0.024}],
    a_sit: [{Rax: -0.024, Ray: 0.032, Raz: 0.032, Lax: 0.032, Lay: 0.032, Laz: 0.032}],
    a_woke: [{Rax: 0.04, Rpx: -0.5, Rwf: -9, Rwd: 8, Lax: 0.056, Laz: 0.016, Lwd: -16}, {Rax: 0.064, Ray: 0.008, Rpx: -0.4, Rwf: -7.2, Rwd: 6.4, Lax: 0.061, Laz: 0.005, Lwd: -12.8}, 0, 0, 0, 0, {Rax: 0.043, Ray: 0.006, Rpx: -0.32, Rwf: -5.76, Rwd: 5.12, Lax: 0.081, Laz: 0.004, Lwd: -10.24}],
    sit: [{Ray: 0.064, Raz: -0.048, Rpx: 0.375, Rpy: 0.25, Rwt: -14}]
  },
  poppy: {
    a_pick: [0, 0, {Rax: 0.04, Ray: 0.064, Raz: 0.032, Rwd: -16, Lax: 0.016, Lay: 0.024, Laz: 0.016}, {Rax: 0.032, Ray: 0.075, Raz: 0.042, Rpx: 0.125, Rwf: -9, Rwd: -4.8, Lax: 0.013, Lay: 0.043, Laz: 0.013}],
    a_lean: [0, 0, {Rax: -0.032, Rpx: -0.5, Rwt: -28, Rwd: -16, Lpz: 0.5}],
    a_folded: [0, 0, {Raz: -0.032, Rwf: 18, Lax: 0.032, Laz: 0.032}],
    a_neck: [0, 0, {Rax: 0.024, Ray: 0.032}, {Rax: 0.051, Ray: 0.002}, {Rax: 0.057, Ray: 0.001}, {Rax: 0.03, Ray: -0.023, Rpx: 0.25, Rpz: -0.25}],
    a_puff: [0, 0, {Lax: -0.024}],
    a_sit: [{Ray: 0.024, Lax: -0.008, Lay: 0.024}],
    a_desk: [{Rax: 0.096, Ray: 0.032, Raz: -0.096, Rpx: 0.375, Rpy: 0.625, Rpz: 1, Rwf: 63, Rwt: -7, Rwd: -4, Lax: 0.016, Lay: 0.096, Laz: -0.096, Lpx: -1, Lpy: -0.25, Lpz: -0.5, Lwt: -14}],
    a_side: [{Rax: -0.016, Ray: 0.04, Raz: 0.04, Rpx: 0.125, Rpy: 1, Rpz: 0.5, Lpx: -0.625, Lpy: -0.25, Lpz: -0.25}],
    a_woke: [{Rax: 0.032, Lax: 0.032, Lpy: -0.25}, {Rax: 0.034, Lax: 0.01, Lpy: -0.2}, 0, 0, 0, 0, {Rax: -0.005, Rpx: 0.5, Lax: 0.04, Lpy: -0.16}],
    sit: [{Rax: 0.016, Ray: 0.12, Raz: -0.056, Rpx: 0.875, Rpz: 0.125, Rwt: -14, Lay: 0.008}]
  },
  harrow: {
    a_think: [0, 0, {Rax: 0.032, Lax: 0.016, Laz: 0.032, Lpx: 0.25}],
    a_pick: [0, 0, {Rax: 0.032, Raz: -0.032, Rpx: 0.5, Rpy: 0.375, Lax: 0.096, Lay: -0.016, Lwt: 28, Lwd: -16}, {Rax: 0.058, Raz: -0.002, Rpx: -0.1, Rpy: 0.3, Lax: 0.109, Lay: 0.003, Lwt: 22.4, Lwd: -12.8}],
    a_take: [0, 0, 0, {Rax: 0.016, Ray: 0.008, Raz: 0.032, Rpx: 0.5}],
    a_fist: [0, 0, {Rpx: 0.25}],
    a_lean: [0, 0, {Rax: 0.032, Ray: -0.032, Rpx: 0.375, Rpy: 0.5, Rwd: 16, Lax: 0.032, Lay: 0.024, Lpx: 0.125}],
    a_folded: [0, 0, {Rax: 0.056, Ray: -0.064, Rpy: 0.5}],
    a_neck: [0, 0, 0, {Rax: 0.024}],
    a_tape: [0, {Lax: 0.016, Lay: -0.032}],
    a_new: [0, 0, {Rax: 0.008, Ray: 0.016, Raz: 0.032}],
    a_puff: [0, 0, {Rax: 0.016, Ray: 0.032, Rpx: -0.75, Rpy: -0.25, Rpz: -0.25, Rwf: -18, Lax: 0.032, Lay: 0.016, Laz: -0.032, Lpy: -0.5, Lwf: -18}],
    a_empty: [0, {Rax: 0.016, Lax: 0.016, Lay: -0.024, Laz: -0.032, Lpx: 0.375}],
    a_sit: [{Rax: 0.016, Ray: 0.016, Raz: 0.032, Rpx: -0.5, Lax: -0.024, Lay: 0.032, Lpx: -0.5, Lwf: 18}],
    a_side: [{Rax: -0.032, Ray: 0.032, Rpx: 0.25, Rpy: 0.5, Rpz: 0.5, Rwt: -7, Lax: 0.008, Lpx: 0.25, Lpy: 0.5, Lpz: 0.5, Lwf: -13.5, Lwt: 14}],
    a_woke: [{Rax: 0.048, Ray: 0.024, Raz: 0.016, Rpx: -0.375, Rpy: -0.5, Rpz: -0.25, Rwf: -18, Rwt: -7, Lax: 0.056, Lay: 0.008, Lpx: -0.5, Lpy: -0.25, Lpz: 0.125, Lwf: -18}, {Rax: 0.07, Ray: 0.003, Raz: 0.005, Rpx: -0.3, Rpy: 0.1, Rpz: -0.2, Rwf: -14.4, Rwt: -5.6, Lax: 0.077, Lay: -0.002, Lpx: -0.4, Lpy: -0.2, Lpz: 0.1, Lwf: -14.4}],
    sit: [{Ray: 0.064, Raz: -0.032, Rpy: 0.5, Rpz: 0.5, Rwf: 9, Rwd: -16}]
  },
  gus: {
    a_think: [0, 0, {Rax: 0.008, Lax: 0.024, Lay: 0.008, Laz: 0.024}],
    a_pick: [0, 0, {Rax: 0.032, Raz: -0.024, Rpx: 0.25, Rwt: 21, Rwd: 12, Lay: 0.032, Lpx: 0.125, Lwd: 4}, {Rax: 0.042, Raz: -0.027, Rpx: 0.2, Rpz: -0.25, Rwt: -4.2, Rwd: 1.6, Lax: 0.032, Lay: 0.058, Laz: -0.032, Lpx: 0.975, Lpy: 0.25, Lpz: 0.5, Lwf: 36, Lwt: -28, Lwd: 3.2}],
    a_take: [0, 0, 0, {Rax: 0.016, Ray: 0.008, Raz: 0.016, Rpx: 0.25}],
    a_lean: [0, 0, {Rax: 0.064, Ray: 0.008, Raz: 0.064, Rpy: 0.25, Rwf: -18, Rwd: -16, Lax: 0.032, Laz: 0.032, Lpx: -0.5, Lwf: 4.5, Lwt: 7, Lwd: 4}],
    a_folded: [0, 0, {Rax: 0.032, Raz: 0.032, Rpx: -0.375, Rwf: -54, Lax: 0.032, Laz: 0.032, Lpx: -0.5, Lpy: 0.25, Lpz: 0.25}],
    a_neck: [0, 0, {Rax: 0.008}, {Rax: 0.038}, 0, {Rax: 0.039}],
    a_tape: [0, {Lax: 0.008, Lay: 0.008, Lpx: 0.125}],
    a_new: [0, 0, {Rax: 0.008, Ray: 0.016, Rpx: 0.25, Rpy: -0.5}],
    a_puff: [0, 0, {Rax: 0.064, Raz: -0.032, Rpx: 0.25, Rwd: 16, Lax: 0.016, Lay: 0.024, Lpx: -0.5, Lpy: -0.5}],
    a_empty: [0, {Rax: 0.024, Lax: 0.032, Laz: -0.024}],
    a_sit: [{Rax: -0.008, Ray: 0.016, Raz: -0.032, Rpx: -0.25, Rpy: -0.125, Lax: -0.024, Lay: 0.032}],
    a_desk: [{Ray: 0.048, Raz: -0.032, Rpx: -0.25, Rwd: -32, Lax: 0.04, Lay: 0.032, Laz: -0.096, Lpx: 0.5, Lpz: -0.5, Lwt: -28}],
    a_side: [{Rax: -0.016, Ray: 0.064, Rpx: 0.25, Rpy: 1, Rpz: 0.5, Lax: 0.04, Lay: 0.008, Laz: 0.032, Lpx: -0.5, Lpy: 1}],
    a_woke: [{Ray: 0.064, Raz: -0.048, Rpx: 0.25, Rpy: 0.25, Rwt: -14, Rwd: -32, Lax: 0.064, Lay: 0.04, Laz: -0.008, Lpx: 0.625, Lpy: 0.5, Lwf: 18, Lwt: 28, Lwd: -16}, {Rax: -0.032, Ray: 0.051, Raz: -0.038, Rpx: -0.3, Rpy: -0.05, Rwt: -11.2, Rwd: -25.6, Lax: 0.083, Lay: -0.008, Laz: -0.006, Lpy: 0.15, Lwf: 5.4, Lwt: 22.4, Lwd: -12.8}, 0, 0, 0, 0, {Rax: -0.002, Ray: 0.009, Raz: 0.001, Rpx: -0.24, Rpy: -0.04, Rwt: -8.96, Rwd: -16.48, Lax: 0.091, Lay: 0.018, Laz: 0.027, Lpy: 0.12, Lwf: -0.18, Lwt: 10.92, Lwd: -2.24}],
    sit: [{Rax: 0.008, Ray: 0.096, Raz: -0.016, Rpx: 0.125, Rpy: 0.5, Rwf: 18, Rwt: -28}]
  }
};
