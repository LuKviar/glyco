package fr.lukasvachet.glyco;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Reçoit l'état de l'application (protocole, dernier calcul) et rafraîchit le widget. */
@CapacitorPlugin(name = "GlycoWidget")
public class GlycoWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String state = call.getString("state");
        if (state == null) {
            call.reject("state manquant");
            return;
        }
        Context context = getContext();
        context.getSharedPreferences(GlycoWidgetProvider.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(GlycoWidgetProvider.KEY_STATE, state)
            .apply();
        GlycoWidgetProvider.refreshAll(context);
        call.resolve();
    }
}
