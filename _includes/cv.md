{% include heading.html key="education" %}
======
{: #education}

{% for row in profile.education -%}
* {{ row[3] }}{% if page.lang == 'zh' %}，{{ row[1] }}{{ row[2] }}，{% else %}, {{ row[2] }}, {{ row[1] }}, {% endif %}<span class="period">{{ row[0] }}</span>
{% endfor %}
{% include heading.html key="projects" %}
======
{: #projects}

{% for project in profile.projects -%}
* **{{ project.title }}**
  * {{ project.meta | escape }}
  * {{ project.description }}
{% endfor %}
{% include heading.html key="honors" %}
======
{: #honors}

{% for honor in profile.honors -%}
* {{ honor }}
{% endfor %}
