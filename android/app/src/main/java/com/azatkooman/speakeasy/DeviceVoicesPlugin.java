package com.azatkooman.speakeasy;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Set;

/**
 * The voices this device can speak with, and the way to its voice settings.
 *
 * The speech plugin lists voices too, but leaves out whether one is really
 * installed. A child's word must be heard without the internet, so only voices
 * that are on the device and work offline are given to the app.
 */
@CapacitorPlugin(name = "DeviceVoices")
public class DeviceVoicesPlugin extends Plugin {

    @PluginMethod
    public void getVoices(PluginCall call) {
        // A fresh engine each time: it sees a voice that was added a moment ago.
        final TextToSpeech[] engine = new TextToSpeech[1];
        engine[0] = new TextToSpeech(getContext(), status -> {
            // Later, on the main thread, when engine[0] is sure to be set.
            getActivity().runOnUiThread(() -> {
                JSArray list = new JSArray();
                try {
                    Set<Voice> voices = status == TextToSpeech.SUCCESS ? engine[0].getVoices() : null;
                    if (voices != null) {
                        for (Voice voice : voices) {
                            if (voice.isNetworkConnectionRequired()) continue;
                            Set<String> features = voice.getFeatures();
                            if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                            JSObject item = new JSObject();
                            item.put("id", voice.getName());
                            item.put("lang", voice.getLocale().toLanguageTag());
                            list.put(item);
                        }
                    }
                } catch (RuntimeException e) {
                    // Some engines fail here. The voice still speaks; only the list is missing.
                } finally {
                    if (engine[0] != null) engine[0].shutdown();
                }
                JSObject result = new JSObject();
                result.put("voices", list);
                call.resolve(result);
            });
        });
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            getActivity().startActivity(new Intent("com.android.settings.TTS_SETTINGS"));
        } catch (ActivityNotFoundException | SecurityException e) {
            // Not every maker has that screen. Accessibility is where it usually is.
            getActivity().startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
        }
        call.resolve();
    }
}
