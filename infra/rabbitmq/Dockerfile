FROM rabbitmq:4-management-alpine
COPY cluster.conf /etc/rabbitmq/conf.d/20-cluster.conf
# Os três nós precisam do mesmo cookie para formarem o cluster
COPY --chown=rabbitmq:rabbitmq --chmod=400 erlang.cookie /var/lib/rabbitmq/.erlang.cookie
