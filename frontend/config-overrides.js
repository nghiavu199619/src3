const fs = require('fs');

module.exports = {
  devServer: (config) => {
    config.https = {
      key: fs.readFileSync('C:/db/ssl/kload.net/private.key'),
      cert: fs.readFileSync('C:/db/ssl/kload.net/fullchain.pem'),
    };
    config.port = 443;
    return config;
  }
};
