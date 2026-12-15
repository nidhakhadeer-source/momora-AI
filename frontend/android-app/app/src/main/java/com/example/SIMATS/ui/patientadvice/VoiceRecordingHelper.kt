package com.example.SIMATS.ui.patientadvice

import android.content.Context
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.os.Build
import android.util.Log
import java.io.File
import java.io.IOException

class AudioRecorder(private val context: Context) {
    private var recorder: MediaRecorder? = null
    private var currentOutputFile: File? = null
    private var startTimeMillis: Long = 0L

    val isRecording: Boolean
        get() = recorder != null

    fun start(outputFile: File): Result<Unit> {
        return try {
            stop()
            currentOutputFile = outputFile
            recorder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                MediaRecorder(context)
            } else {
                @Suppress("DEPRECATION")
                MediaRecorder()
            }.apply {
                setAudioSource(MediaRecorder.AudioSource.MIC)
                setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
                setAudioSamplingRate(44100)
                setAudioEncodingBitRate(96000)
                setOutputFile(outputFile.absolutePath)
                prepare()
                start()
            }
            startTimeMillis = System.currentTimeMillis()
            Result.success(Unit)
        } catch (e: Exception) {
            Log.e("AudioRecorder", "Failed to start recording: ${e.message}", e)
            recorder?.release()
            recorder = null
            Result.failure(e)
        }
    }

    fun stop(): Long {
        val duration = if (startTimeMillis > 0) System.currentTimeMillis() - startTimeMillis else 0L
        try {
            recorder?.apply {
                stop()
                reset()
                release()
            }
        } catch (e: Exception) {
            Log.w("AudioRecorder", "Error stopping recorder: ${e.message}")
        } finally {
            recorder = null
            startTimeMillis = 0L
        }
        return duration
    }

    fun cancel() {
        try {
            stop()
            currentOutputFile?.let { file ->
                if (file.exists()) {
                    file.delete()
                }
            }
        } catch (_: Exception) {}
        currentOutputFile = null
    }
}

class AudioPlayer {
    private var mediaPlayer: MediaPlayer? = null
    private var currentPlayingUri: String? = null

    val isPlaying: Boolean
        get() = try {
            mediaPlayer?.isPlaying == true
        } catch (_: Exception) {
            false
        }

    val currentUri: String?
        get() = currentPlayingUri

    fun play(
        uriOrPath: String,
        onCompletion: () -> Unit = {},
        onError: (String) -> Unit = {}
    ) {
        try {
            if (currentPlayingUri == uriOrPath && mediaPlayer != null) {
                if (mediaPlayer?.isPlaying == true) {
                    mediaPlayer?.pause()
                    return
                } else {
                    mediaPlayer?.start()
                    return
                }
            }

            stop()
            currentPlayingUri = uriOrPath
            mediaPlayer = MediaPlayer().apply {
                setDataSource(uriOrPath)
                setOnPreparedListener { mp ->
                    mp.start()
                }
                setOnCompletionListener {
                    currentPlayingUri = null
                    onCompletion()
                }
                setOnErrorListener { _, what, extra ->
                    Log.e("AudioPlayer", "Playback error: what=$what, extra=$extra")
                    currentPlayingUri = null
                    onError("Playback failed ($what)")
                    true
                }
                prepareAsync()
            }
        } catch (e: IOException) {
            Log.e("AudioPlayer", "Failed to play audio: ${e.message}", e)
            currentPlayingUri = null
            onError(e.message ?: "Could not open audio file")
        }
    }

    fun pause() {
        try {
            if (mediaPlayer?.isPlaying == true) {
                mediaPlayer?.pause()
            }
        } catch (_: Exception) {}
    }

    fun stop() {
        try {
            mediaPlayer?.apply {
                if (isPlaying) {
                    stop()
                }
                reset()
                release()
            }
        } catch (_: Exception) {}
        mediaPlayer = null
        currentPlayingUri = null
    }

    fun release() {
        stop()
    }
}
