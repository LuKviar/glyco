package fr.lukasvachet.glyco;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONObject;

/** Widget d'écran d'accueil : moment du repas, dose normale et dernier calcul. */
public class GlycoWidgetProvider extends AppWidgetProvider {

    static final String PREFS = "glyco_widget";
    static final String KEY_STATE = "state";
    private static final String[] MOMENTS = { "matin", "midi", "soir" };
    private static final String[] LABELS = { "Matin", "Midi", "Soir" };

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            manager.updateAppWidget(id, build(context));
        }
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, GlycoWidgetProvider.class));
        for (int id : ids) {
            manager.updateAppWidget(id, build(context));
        }
    }

    private static RemoteViews build(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_glyco);

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pending = PendingIntent.getActivity(
            context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, pending);

        String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_STATE, null);
        try {
            JSONObject state = raw == null ? null : new JSONObject(raw);
            if (state == null || !state.optBoolean("ready", false)) {
                views.setTextViewText(R.id.widget_moment, "Glyco");
                views.setTextViewText(R.id.widget_dose, context.getString(R.string.widget_setup));
                views.setTextViewText(R.id.widget_last, context.getString(R.string.widget_tap));
                return views;
            }

            int m = currentMoment(state.getJSONObject("horaires"));
            JSONObject doses = state.getJSONObject("doses");
            String rapide = state.optString("rapide", "");
            views.setTextViewText(R.id.widget_moment,
                LABELS[m] + " · " + (rapide.isEmpty() ? "insuline rapide" : rapide));
            views.setTextViewText(R.id.widget_dose, doses.optInt(MOMENTS[m]) + " UI · dose normale");

            JSONObject last = state.optJSONObject("last");
            if (last != null) {
                DecimalFormat g = new DecimalFormat("0.00", DecimalFormatSymbols.getInstance(Locale.FRANCE));
                Calendar t = Calendar.getInstance();
                t.setTimeInMillis(last.optLong("t"));
                views.setTextViewText(R.id.widget_last, String.format(Locale.FRANCE,
                    "Dernier : %s g/L → %d UI · %02d:%02d",
                    g.format(last.optDouble("g")), last.optInt("d"),
                    t.get(Calendar.HOUR_OF_DAY), t.get(Calendar.MINUTE)));
            } else {
                views.setTextViewText(R.id.widget_last, context.getString(R.string.widget_tap));
            }
        } catch (Exception e) {
            views.setTextViewText(R.id.widget_moment, "Glyco");
            views.setTextViewText(R.id.widget_dose, context.getString(R.string.widget_setup));
            views.setTextViewText(R.id.widget_last, context.getString(R.string.widget_tap));
        }
        return views;
    }

    /** Même règle que l'application : le dernier horaire de début passé, sinon celui de la veille. */
    private static int currentMoment(JSONObject horaires) {
        Calendar now = Calendar.getInstance();
        int n = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        int[] start = new int[3];
        for (int i = 0; i < 3; i++) {
            String[] p = horaires.optString(MOMENTS[i], "00:00").split(":");
            start[i] = Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
        }
        int latest = 0;
        for (int i = 1; i < 3; i++) if (start[i] > start[latest]) latest = i;
        int best = -1;
        for (int i = 0; i < 3; i++) {
            if (n >= start[i] && (best < 0 || start[i] > start[best])) best = i;
        }
        return best < 0 ? latest : best;
    }
}
