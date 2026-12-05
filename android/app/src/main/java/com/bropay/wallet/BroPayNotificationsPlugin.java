package com.bropay.wallet;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "BroPayNotifications",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class BroPayNotificationsPlugin extends Plugin {

    private static final String CHANNEL_TRANSACTIONS = "bropay_transactions";
    private static final String CHANNEL_REWARDS = "bropay_rewards";

    @Override
    public void load() {
        ensureChannels();
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager =
                (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager == null) return;

            NotificationChannel txChannel = new NotificationChannel(
                CHANNEL_TRANSACTIONS,
                "Orders & Settlements",
                NotificationManager.IMPORTANCE_HIGH
            );
            txChannel.setDescription("Live order approvals, UPI payouts, and wallet transfers.");
            txChannel.enableVibration(true);

            NotificationChannel rewardChannel = new NotificationChannel(
                CHANNEL_REWARDS,
                "Rewards & Commission Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            rewardChannel.setDescription("Boosted order commission drops, milestone bonuses, and USDT offers.");
            rewardChannel.enableVibration(true);

            manager.createNotificationChannel(txChannel);
            manager.createNotificationChannel(rewardChannel);
        }
    }

    private boolean isPermissionGranted() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return ContextCompat.checkSelfPermission(
                getContext(),
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED;
        }
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }

    @PluginMethod
    public void hasNotificationPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", isPermissionGranted());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || isPermissionGranted()) {
            JSObject ret = new JSObject();
            ret.put("granted", isPermissionGranted());
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationsPermCallback");
    }

    @PermissionCallback
    private void notificationsPermCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("notifications") == PermissionState.GRANTED || isPermissionGranted());
        call.resolve(ret);
    }

    @PluginMethod
    public void showLocalNotification(PluginCall call) {
        String title = call.getString("title", "BroPay Alert");
        String body = call.getString("body", "");
        String rawChannel = call.getString("channel", "rewards");
        String notifKey = call.getString("id", String.valueOf(System.currentTimeMillis()));

        if (!isPermissionGranted()) {
            JSObject ret = new JSObject();
            ret.put("shown", false);
            ret.put("reason", "permission_denied");
            call.resolve(ret);
            return;
        }

        ensureChannels();

        String channelId = "transactions".equals(rawChannel)
            ? CHANNEL_TRANSACTIONS
            : CHANNEL_REWARDS;

        Intent launchIntent = new Intent(getContext(), MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);

        int pendingFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pendingIntent = PendingIntent.getActivity(getContext(), 0, launchIntent, pendingFlags);

        int smallIconRes = getContext().getApplicationInfo().icon;
        if (smallIconRes == 0) {
            smallIconRes = android.R.drawable.ic_dialog_info;
        }

        NotificationCompat.Builder builder = new NotificationCompat.Builder(getContext(), channelId)
            .setSmallIcon(smallIconRes)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent);

        int intId = Math.abs(notifKey.hashCode());
        NotificationManagerCompat.from(getContext()).notify(intId, builder.build());

        JSObject ret = new JSObject();
        ret.put("shown", true);
        call.resolve(ret);
    }
}
