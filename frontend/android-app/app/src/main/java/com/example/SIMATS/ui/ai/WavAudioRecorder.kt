package com.example.SIMATS.ui.ai

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.util.Log
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.util.concurrent.atomic.AtomicBoolean

class WavAudioRecorder(private val context: Context) {
    private var audioRecord: AudioRecord? = null
    private var recordingThread: Thread? = null
    private val isRecording = AtomicBoolean(false)
    private var currentOutputFile: File? = null
    private var startTimeMillis: Long = 0L

    val isRecordingActive: Boolean
        get() = isRecording.get()

    @SuppressLint("MissingPermission")
    fun start(outputFile: File): Result<Unit> {
        return try {
            stop()
            currentOutputFile = outputFile
            val sampleRate = 16000
            val channelConfig = AudioFormat.CHANNEL_IN_MONO
            val audioFormat = AudioFormat.ENCODING_PCM_16BIT
            val minBufferSize = AudioRecord.getMinBufferSize(sampleRate, channelConfig, audioFormat)
            val bufferSize = maxOf(minBufferSize * 2, 4096)

            val recorder = AudioRecord(
                MediaRecorder.AudioSource.MIC,
                sampleRate,
                channelConfig,
                audioFormat,
                bufferSize
            )

            if (recorder.state != AudioRecord.STATE_INITIALIZED) {
                recorder.release()
                return Result.failure(IllegalStateException("AudioRecord initialization failed"))
            }

            audioRecord = recorder
            recorder.startRecording()
            isRecording.set(true)
            startTimeMillis = System.currentTimeMillis()

            val rawPcmFile = File(context.cacheDir, "temp_rec_${System.currentTimeMillis()}.pcm")

            recordingThread = Thread {
                val data = ByteArray(bufferSize)
                var fos: FileOutputStream? = null
                try {
                    fos = FileOutputStream(rawPcmFile)
                    while (isRecording.get()) {
                        val read = recorder.read(data, 0, data.size)
                        if (read > 0) {
                            fos.write(data, 0, read)
                        }
                    }
                } catch (e: Exception) {
                    Log.e("WavAudioRecorder", "Recording read error: ${e.message}")
                } finally {
                    try { fos?.close() } catch (_: Exception) {}
                    // Convert raw PCM to standard WAV
                    pcmToWav(rawPcmFile, outputFile, sampleRate, 1, 16)
                    if (rawPcmFile.exists()) {
                        rawPcmFile.delete()
                    }
                }
            }.apply { start() }

            Result.success(Unit)
        } catch (e: Exception) {
            Log.e("WavAudioRecorder", "Failed to start audio recording: ${e.message}", e)
            Result.failure(e)
        }
    }

    fun stop(): Long {
        val duration = if (startTimeMillis > 0) System.currentTimeMillis() - startTimeMillis else 0L
        try {
            isRecording.set(false)
            audioRecord?.apply {
                if (state == AudioRecord.STATE_INITIALIZED) {
                    stop()
                }
                release()
            }
            recordingThread?.join(1000)
        } catch (e: Exception) {
            Log.w("WavAudioRecorder", "Error stopping recorder: ${e.message}")
        } finally {
            audioRecord = null
            recordingThread = null
            startTimeMillis = 0L
        }
        return duration
    }

    fun cancel() {
        try {
            stop()
            currentOutputFile?.let {
                if (it.exists()) it.delete()
            }
        } catch (_: Exception) {}
        currentOutputFile = null
    }

    private fun pcmToWav(pcmFile: File, wavFile: File, sampleRate: Int, channels: Int, bitsPerSample: Int) {
        if (!pcmFile.exists()) return
        val pcmDataLength = pcmFile.length()
        val totalDataLen = pcmDataLength + 36
        val byteRate = sampleRate * channels * bitsPerSample / 8

        val header = ByteArray(44)
        // RIFF/WAVE header
        header[0] = 'R'.code.toByte()
        header[1] = 'I'.code.toByte()
        header[2] = 'F'.code.toByte()
        header[3] = 'F'.code.toByte()
        header[4] = (totalDataLen and 0xff).toByte()
        header[5] = ((totalDataLen shr 8) and 0xff).toByte()
        header[6] = ((totalDataLen shr 16) and 0xff).toByte()
        header[7] = ((totalDataLen shr 24) and 0xff).toByte()
        header[8] = 'W'.code.toByte()
        header[9] = 'A'.code.toByte()
        header[10] = 'V'.code.toByte()
        header[11] = 'E'.code.toByte()
        // 'fmt ' chunk
        header[12] = 'f'.code.toByte()
        header[13] = 'm'.code.toByte()
        header[14] = 't'.code.toByte()
        header[15] = ' '.code.toByte()
        header[16] = 16 // 4 bytes: size of 'fmt ' chunk
        header[17] = 0
        header[18] = 0
        header[19] = 0
        header[20] = 1 // format = 1 (PCM)
        header[21] = 0
        header[22] = channels.toByte()
        header[23] = 0
        header[24] = (sampleRate and 0xff).toByte()
        header[25] = ((sampleRate shr 8) and 0xff).toByte()
        header[26] = ((sampleRate shr 16) and 0xff).toByte()
        header[27] = ((sampleRate shr 24) and 0xff).toByte()
        header[28] = (byteRate and 0xff).toByte()
        header[29] = ((byteRate shr 8) and 0xff).toByte()
        header[30] = ((byteRate shr 16) and 0xff).toByte()
        header[31] = ((byteRate shr 24) and 0xff).toByte()
        header[32] = ((channels * bitsPerSample) / 8).toByte() // block align
        header[33] = 0
        header[34] = bitsPerSample.toByte() // bits per sample
        header[35] = 0
        // 'data' chunk
        header[36] = 'd'.code.toByte()
        header[37] = 'a'.code.toByte()
        header[38] = 't'.code.toByte()
        header[39] = 'a'.code.toByte()
        header[40] = (pcmDataLength and 0xff).toByte()
        header[41] = ((pcmDataLength shr 8) and 0xff).toByte()
        header[42] = ((pcmDataLength shr 16) and 0xff).toByte()
        header[43] = ((pcmDataLength shr 24) and 0xff).toByte()

        FileInputStream(pcmFile).use { fis ->
            FileOutputStream(wavFile).use { fos ->
                fos.write(header, 0, 44)
                val buffer = ByteArray(4096)
                var bytesRead: Int
                while (fis.read(buffer).also { bytesRead = it } != -1) {
                    fos.write(buffer, 0, bytesRead)
                }
            }
        }
    }
}
