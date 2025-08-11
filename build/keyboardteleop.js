/**
 * @author Russell Toris - rctoris@wpi.edu
 */

var KEYBOARDTELEOP = KEYBOARDTELEOP || {
  REVISION: '0.4.0-SNAPSHOT'
};

/**
 * Manages connection to the server and all interactions with ROS.
 *
 * Emits the following events:
 *   * 'change' - emitted when a change in speed occurs
 *
 * @constructor
 * @param options - possible keys include:
 *   * ros - the ROSLIB.Ros connection handle
 *   * topic (optional) - the Twist topic to publish to, like '/cmd_vel'
 *   * throttle (optional) - a constant throttle for the speed
 */
KEYBOARDTELEOP.Teleop = function (options) {
  var that = this;
  options = options || {};
  var ros = options.ros;
  var topic = options.topic || '/real_robot/real_diff_controller/cmd_vel_unstamped';
  var throttle = options.throttle || 1.0;

  this.scale = 1.0;

  var x = 0, y = 0, z = 0;

  // Subscribe to /client_count just once
  var listener = new ROSLIB.Topic({
    ros: ros,
    name: '/client_count',
    messageType: 'std_msgs/Int32'
  });

  listener.subscribe(function (message) {
    console.log("Client Count:", message.data);
    // Unsubscribe after first message
    listener.unsubscribe();
  });

  // Keyboard handling
  var handleKey = function (keyCode, keyDown) {
    var oldX = x, oldY = y, oldZ = z;
    var speed = keyDown ? 1 : 0;
    var pub = true;

    // Reset movement
    x = 0;
    y = 0;
    z = 0;

    switch (keyCode) {
      case 87: // W
        x = 1 * speed;
        break;
      case 83: // S
        x = -1 * speed;
        break;
      case 65: // A
        z = -2 * speed;
        break;
      case 68: // D
        z = 2 * speed;
        break;
      case 81: // Q
        y = 0.5 * speed;
        break;
      case 69: // E
        y = -0.5 * speed;
        break;
      default:
        pub = false;
    }

    if (pub) {
      var cmdVel = new ROSLIB.Topic({
        ros: ros,
        name: topic,
        messageType: 'geometry_msgs/Twist'
      });

      var move_msg = new ROSLIB.Message({
          linear: {
            x: x * that.scale * throttle,
            y: y * that.scale * throttle,
            z: 0.0
          },
          angular: {
            x: 0.0,
            y: 0.0,
            z: z * that.scale * throttle
          }

      });

      cmdVel.publish(move_msg);

      if (oldX !== x || oldY !== y || oldZ !== z) {
        that.emit('change', move_msg);
      }
    }
  };

  // Expose handleKey to external joystick
  KEYBOARDTELEOP.handleKey = handleKey;

  // Register keyboard events
  var body = document.getElementsByTagName('body')[0];
  body.addEventListener('keydown', function (e) {
    handleKey(e.keyCode, true);
  }, false);
  body.addEventListener('keyup', function (e) {
    handleKey(e.keyCode, false);
  }, false);
};

KEYBOARDTELEOP.Teleop.prototype.__proto__ = EventEmitter2.prototype;
