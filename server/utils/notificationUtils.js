const Notification = require("../models/Notification");

const createNotification = async ({
  recipient,
  type,
  title,
  message,
  community = null,
  event = null,
  post = null,
}) => {
  try {
    return await Notification.create({
      recipient,
      type,
      title,
      message,
      community,
      event,
      post,
    });
  } catch (error) {
    console.error("Create notification error:", error);
    return null;
  }
};

const createNotificationsForUsers = async ({
  recipients,
  type,
  title,
  message,
  community = null,
  event = null,
  post = null,
}) => {
  try {
    const uniqueRecipients = [
      ...new Set(
        recipients.map((recipient) =>
          recipient.toString()
        )
      ),
    ];

    if (uniqueRecipients.length === 0) {
      return [];
    }

    const notifications = uniqueRecipients.map(
      (recipient) => ({
        recipient,
        type,
        title,
        message,
        community,
        event,
        post,
      })
    );

    return await Notification.insertMany(
      notifications
    );
  } catch (error) {
    console.error(
      "Create multiple notifications error:",
      error
    );

    return [];
  }
};

module.exports = {
  createNotification,
  createNotificationsForUsers,
};